"""Clockwise, camera-facing-out patrol for the raised grass island with divided ponds.

All measurements are on Runtime's 1280x720 view. No map, recorded route or key replay.
"""
from __future__ import annotations

from dataclasses import dataclass
import math

import cv2
import numpy as np

from coastal_vision import extract_shore_features, match_shore_progress
from navigation.controller import relative_camera
from navigation.models import NavigationError
from pond_ring import PondRing, forward_water
from task_control import task_time


@dataclass(frozen=True)
class Bank:
    edge: float       # projected waterline y at x=640
    angle: float      # positive = rotate camera clockwise
    divider: bool
    side_clear: bool
    rear_clear: bool
    front_clear: bool


def inspect_bank(frame):
    """Use the grass-facing edge, not the far wall, foam or fish shadows."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    water = cv2.inRange(hsv, (66, 55, 38), (108, 255, 255))
    grass = cv2.inRange(hsv, (19, 55, 45), (65, 255, 255))
    water = cv2.morphologyEx(water, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    water = cv2.morphologyEx(water, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8))
    # Reject tiny isolated patches. Keep both sides of a narrow grass partition.
    _, labels, stats, _ = cv2.connectedComponentsWithStats(water)
    keep = stats[:, cv2.CC_STAT_AREA] >= 6500
    keep[0] = False
    wet = keep[labels]
    dry = grass != 0
    # In pitched gameplay the feet are around y=460. Water beside the
    # torso at y=385 is expected at a close bank, not a submerged player.
    if wet[440:503, 565:715].mean() > .12 or dry[450:540, 405:875].mean() < .42:
        return None
    # Columns cover the two sides of the avatar; exclude the HUD and far periphery.
    xs = np.arange(340, 951, 10)
    strips = wet[85:541, 336:956].reshape(456, len(xs), 10).sum(axis=2) >= 6
    ys = 540 - np.argmax(strips[::-1], axis=0)
    valid = (strips.sum(axis=0) >= 32) & (ys >= 152) & (ys < 533)
    # Only accept genuine grass below a water edge; exclude vertical walls.
    support = np.array([dry[y+3:y+52, x-5:x+5].mean() for x, y in zip(xs, ys)])
    valid &= support > .30
    left = valid & (xs >= 410) & (xs <= 600)
    right = valid & (xs >= 680) & (xs <= 870)
    def clear(y0, y1, x0, x1):
        return (wet[y0:y1, x0:x1].mean() < .018 and dry[y0:y1, x0:x1].mean() > .55)

    side = clear(385, 476, 710, 812)
    rear = clear(486, 566, 560, 720)
    front = clear(304, 384, 545, 735)
    # A square elbow can have a vertical right bank with no bottom edge in view.
    flank = wet[380:489, 735:875].mean() > .30 or wet[385:476, 710:812].mean() > .018
    if left.sum() >= 7 and flank and right.sum() < 5:
        return Bank(float(np.median(ys[left])), 28., False, False, rear, front)
    if left.sum() < 5 or right.sum() < 5:
        return None
    lx, rx = np.median(xs[left]), np.median(xs[right])
    ly, ry = np.median(ys[left]), np.median(ys[right])
    slope = (ry-ly)/(rx-lx)
    if abs(slope) > 1.3:
        return None
    edge = ly + slope*(640-lx)
    centre = valid & (xs >= 600) & (xs <= 680)
    if centre.sum() >= 4:
        edge = np.median(ys[centre])
    angle = math.degrees(math.atan(slope))
    # Close shore: the hat and body hide the centre and the otherwise
    # horizontal waterline intrudes into the side probe. Retreat only.
    if (333 < edge <= 438 and abs(angle) <= 18 and rear
            and wet[185:290, 548:732].mean() > .65
            and dry[425:465, 555:725].mean() > .28):
        return Bank(float(edge), float(angle), False, False, rear, False)
    # A bend starts on the right before it reaches screen centre.
    if flank and angle >= -4:
        angle = max(20., angle)
    if not 155 <= edge <= 392:
        return None
    mid = int(edge)
    # Probe above the hat, not through it. The side columns still determine
    # the near edge, and both banks must remain visible across a real gap.
    top = min(295, mid)
    centre_band = np.s_[max(85, top-80):top, 603:677]
    divider = wet[centre_band].mean() < .24
    if divider:
        # A gap is only traversable when water resumes at comparable height
        # on the other side and the separating strip is green.
        if (abs(ly-ry) > 50 or dry[centre_band].mean() < .38
                or xs[right].min()-xs[left].max() > 245):
            return None
    return Bank(float(edge), float(angle), bool(divider), side, rear, front)


def steer(bank):
    """A step is either a turn or one short translation, never both."""
    if bank is None:
        raise NavigationError("未看清内岸和前方水面，请从直岸草地面水启动。")
    if bank.edge > 333 and not bank.side_clear and bank.rear_clear and abs(bank.angle) <= 18:
        return "backward", .065
    if abs(bank.angle) > 8:
        return "turn", int(np.clip(round(bank.angle*5), -105, 105))
    if bank.edge > 333:
        if not bank.rear_clear:
            raise NavigationError("太靠近水边且后方不清晰，已停步。")
        return "backward", .065
    if bank.edge < 246 and not bank.divider:
        if not bank.front_clear:
            raise NavigationError("前方不是连续草地，取消靠岸。")
        return "forward", .065
    if not bank.side_clear:
        raise NavigationError("顺时针通道被遮挡，已停止移动。")
    return "right", (.085 if bank.divider else .115)


def _landmarks(frame):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    return extract_shore_features(frame, ocean_mask=cv2.inRange(hsv, (66, 55, 38), (108, 255, 255)))


def _progress(reference, before, after):
    # Reuse the coastal rigid transform; right strafe scrolls the scene left,
    # unlike forward coastal running where the main component is positive y.
    matched, n, dy, dx, angle = match_shore_progress(reference, _landmarks(after))
    if matched and abs(angle) < 8:
        if -190 < dx <= -4 and abs(dy) < max(22, abs(dx)*1.2):
            return "moving", n, dx, dy
        if abs(dx) < 3 and abs(dy) < 5:
            return "static", n, dx, dy
        if dx > 12:
            return "reverse", n, dx, dy
    return ("flow" if side_progress(before, after) else "unknown"), n, dx, dy


def side_progress(before, after):
    """Right strafe should scroll static inland features left; ignore the water and avatar."""
    a, b = [cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) for img in (before, after)]
    # Large scrolls on repeated grass tufts can defeat the local optical-flow window.
    shifts = []
    for x in (220, 755):
        patches = [im[430:590, x:x+300].astype(np.float32) for im in (a, b)]
        (dx, dy), confidence = cv2.phaseCorrelate(*patches, cv2.createHanningWindow((300, 160), cv2.CV_32F))
        if confidence > .26 and -130 < dx < -3 and abs(dy) < max(10, abs(dx)*.65):
            shifts.append(dx)
    if len(shifts) == 2 and abs(shifts[0]-shifts[1]) < 14:
        return True
    mask = np.zeros_like(a)
    mask[388:587, 235:1045] = 255
    mask[:, 525:755] = 0
    mask[cv2.inRange(cv2.cvtColor(before, cv2.COLOR_BGR2HSV), (66, 55, 38), (108, 255, 255)) > 0] = 0
    pts = cv2.goodFeaturesToTrack(a, 120, .012, 10, mask=mask)
    if pts is None or len(pts) < 5:
        return False
    moved, ok, err = cv2.calcOpticalFlowPyrLK(a, b, pts, None, winSize=(25, 25), maxLevel=3)
    if moved is None:
        return False
    good = (ok.ravel() == 1) & (err.ravel() < 24)
    delta = (moved-pts).reshape(-1, 2)[good]
    if len(delta) < 5:
        return False
    dx, dy = np.median(delta, axis=0)
    return -155 < dx < -3 and abs(dy) < max(12, abs(dx)*.85)


class PondPatrol(PondRing):
    """Reuse only the rod/HUD guards and strict pond detector, not taught navigation."""

    def __init__(self, runtime, adapter, vision):
        super().__init__(runtime, adapter, vision)
        self.steps = 0
        self.turns = 0
        self.stalls = 0
        self.static = 0
        self.expired = lambda: False

    def detect(self, frame, detector, tracker):
        water = forward_water(frame)
        if water is None:
            return []
        hits = detector(frame, ocean_mask=water, tracker=tracker)
        # Dark pond shadows can be missed by the marine model. Keep the same
        # component, two-frame stability and solid reticle checks on fallback.
        return hits or detector(frame, ocean_mask=water, tracker=tracker, use_ai=False)

    def _frame(self):
        self.check()
        frame = self.rt.capture()
        self.check()
        if not self.idle(frame):
            raise NavigationError("未确认空闲持竿，环池巡逻已停。")
        return frame

    def _view(self):
        frame = self._frame()
        bank = inspect_bank(frame)
        if bank is None:
            self.rt.sleep(.15)
            frame = self._frame()
            bank = inspect_bank(frame)
        self.check()
        return frame, bank

    def begin(self, mode):
        if mode not in ("patrol_walk", "patrol_fish"):
            raise NavigationError("未知自动巡逻模式。")
        self._frame()
        for _ in range(7):
            self.check()
            if not relative_camera(self.rt.controller, 0, 200):
                raise NavigationError("无法将环池镜头调整为俯视。")
            self.rt.sleep(.035)
        self.rt.sleep(.22)
        frame, bank = self._view()
        if bank is None:
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            behind = cv2.inRange(hsv[550:645, 350:930], (66, 55, 38), (108, 255, 255))
            ahead = cv2.inRange(hsv[180:290, 420:860], (19, 55, 45), (65, 255, 255))
            if np.mean(behind > 0) > .60 and np.mean(ahead > 0) > .55:
                self.rt.log("水面在身后，原地转镜确认岸线。")
                for _ in range(12):
                    self.check()
                    if not relative_camera(self.rt.controller, 155, 0):
                        raise NavigationError("环池原地转镜失败。")
                    self.rt.sleep(.14)
                    frame = self._frame()
                    bank = inspect_bank(frame)
                    if bank is not None and not bank.divider and abs(bank.angle) <= 24:
                        break
                else:
                    raise NavigationError("原地转镜后仍未确认岸线，未移动角色。")
        if bank is None or bank.divider or abs(bank.angle) > 32:
            raise NavigationError("请从任一直岸中段的内侧草地面向水面启动，不要站在分隔埂上。")
        self.rt.log("已识别环池内岸，按顺时针巡逻，无需标点。")
        if mode == "patrol_walk":
            deadline = task_time.monotonic()+60
            self.expired = lambda: task_time.monotonic() >= deadline
            while self.next_station() is not None:
                pass
            self.rt.log(f"60 秒试走结束：侧移 {self.steps} 步，转镜修正 {self.turns} 次。")
        return True

    def next_station(self):
        self.input.release()
        self.rt.sleep(.28)
        moved = 0
        corrections = 0
        crossing = 0
        anchor = None
        while not self.expired():
            frame, bank = self._view()
            action, amount = steer(bank)
            if self.expired():
                break
            if action == "right" and not bank.divider and (not self.station or moved >= 2):
                self.station += 1
                self.rt.log(f"环池巡逻 #{self.station}：岸线 y={bank.edge:.0f}，偏角 {bank.angle:.1f}°。", detail=True)
                return frame
            if action == "turn":
                anchor = None
                corrections += 1
                self.turns += 1
                if corrections > 12 or not relative_camera(self.rt.controller, amount, 0):
                    raise NavigationError("环池转镜未能稳定对岸，已停止。")
                self.rt.sleep(.18)
                continue
            if action != "right":
                anchor = None
                corrections += 1
                if corrections > 12:
                    raise NavigationError("环池岸距反复偏离，已停止。")
            elif bank.divider:
                crossing += 1
                if crossing > 5:
                    raise NavigationError("未能通过分隔草埂，已停止。")
            if action == "right" and anchor is None:
                anchor = frame, _landmarks(frame)
            self.check()
            try:
                self.input.key_down(action)
                self.input.wait(amount, restore=False)
            finally:
                self.input.release()
            self.rt.sleep(.19)
            if action == "right":
                # Camera follow can lag a short tap. Sample again with all
                # keys released. Keep the anchor over uncertain steps only.
                for delay in (0, .24):
                    if delay:
                        self.rt.sleep(delay)
                    after = self._frame()
                    old, features = anchor
                    state, n, dx, dy = _progress(features, old, after)
                    self.rt.log(f"环池位移 {state}：地标 {n}，dx={dx:+.1f} dy={dy:+.1f}，"
                                f"复核={bool(delay)}，岸线 y={bank.edge:.0f}。", detail=True)
                    if state in ("moving", "flow"):
                        break
                if state in ("moving", "flow"):
                    anchor = None
                    self.static = self.stalls = 0
                    moved += 1
                    self.steps += 1
                else:
                    self.stalls += 1
                    self.static = self.static+1 if state == "static" else 0
                    if state == "reverse":
                        raise NavigationError("岸边地标反向移动，已停步，请检查左右移动键。")
                    if self.static >= 2:
                        raise NavigationError("多帧岸边地标确认原地未动，请检查障碍或移动键。")
                    if self.stalls >= 3:
                        raise NavigationError("无法可靠跟踪岸边地标，已停止移动。")
        self.finished = True
        return None
