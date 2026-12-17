"""One manually taught, closed pond circuit. Only local visual features are persisted."""
from __future__ import annotations

import base64
from dataclasses import dataclass
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np

from file_io import read_json, write_json
from fishing_vision import has_fishing_blocking_popup_cue, is_cast_line_active
from navigation.controller import relative_camera
from navigation.models import NavigationError
from task_control import task_time

ROUTE = Path(__file__).resolve().parents[1] / "config" / "pond_ring.json"
MAX_POINTS = 96
PIVOT = np.float32([640, 420])  # game_view normalized ground reference
HOTKEYS = (0x75, 0x76, 0x77)  # F6 transit/start, F7 fishing, F8 close


@dataclass
class Mark:
    xy: np.ndarray
    descriptors: np.ndarray
    fish: bool = False

    def encode(self):
        return {"fish": self.fish, "xy": self.xy.round(2).tolist(),
                "sift": base64.b64encode(self.descriptors.astype(np.uint8).tobytes()).decode("ascii")}

    @classmethod
    def decode(cls, item):
        xy = np.asarray(item["xy"], dtype=np.float32)
        desc = np.frombuffer(base64.b64decode(item["sift"], validate=True), dtype=np.uint8)
        if (type(item["fish"]) is not bool or xy.ndim != 2 or xy.shape[1] != 2
                or not 16 <= len(xy) <= 1400 or desc.size != len(xy)*128
                or not np.isfinite(xy).all() or (xy < 0).any() or (xy >= [1280, 720]).any()):
            raise ValueError("invalid features")
        return cls(xy, desc.reshape(-1, 128).astype(np.float32), item["fish"])


def extract(frame, fish=False):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    mask = np.zeros_like(gray)
    mask[105:610, 160:1120] = 255
    mask[260:555, 530:750] = 0  # exclude avatar, rod and name
    keys, desc = cv2.SIFT_create(nfeatures=1400, contrastThreshold=.018).detectAndCompute(gray, mask)
    if desc is None or len(keys) < 16:
        return None
    return Mark(np.float32([key.pt for key in keys[:1400]]), desc[:1400], fish)


def forward_water(frame):
    """Daylight turquoise pond component ahead; exclude grass dividers and white foam."""
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, (66, 55, 38), (108, 255, 255))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
    votes = np.bincount(labels[120:390, 430:850].ravel(), minlength=len(stats))
    votes[0] = 0
    i = int(votes.argmax())
    if votes[i] < 4000 or stats[i, cv2.CC_STAT_AREA] < 8000:
        return None
    return np.uint8(labels == i)*255


@dataclass(frozen=True)
class Offset:
    dx: float
    dy: float
    yaw: float

    @property
    def arrived(self):
        return math.hypot(self.dx, self.dy) <= 24 and abs(self.yaw) <= 5


def locate(target, current):
    """Project the saved player pivot into the current view, never extrapolate a lost match."""
    if current is None:
        return None
    pairs = cv2.BFMatcher(cv2.NORM_L2).knnMatch(target.descriptors, current.descriptors, k=2)
    matches = {a.trainIdx: a.queryIdx for a, b in pairs if a.distance < .73*b.distance}
    if len(matches) < 12:
        return None
    src = target.xy[list(matches.values())]
    dst = current.xy[list(matches)]
    matrix, inliers = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=5)
    if matrix is None or not np.isfinite(matrix).all():
        return None
    good = inliers.ravel().astype(bool)
    if good.sum() < max(12, len(src)*.55) or cv2.contourArea(cv2.convexHull(src[good])) < 18000:
        return None
    a, b = matrix[:, 0]
    dx, dy = matrix[:, :2] @ PIVOT + matrix[:, 2] - PIVOT
    yaw = math.degrees(math.atan2(b, a))
    if not .86 <= math.hypot(a, b) <= 1.16 or math.hypot(dx, dy) > 290 or abs(yaw) > 38:
        return None
    return Offset(float(dx), float(dy), yaw)


def load(path, profile, require_walk):
    if not path.is_file() or path.stat().st_size > 32*1024*1024:
        raise NavigationError("未找到有效环池路线，请先采集。")
    raw = path.read_bytes()
    try:
        data = json.loads(raw)
        if (data["version"] != 1 or data["profile"] != profile
                or not 3 <= len(data["marks"]) <= MAX_POINTS):
            raise ValueError
        marks = [Mark.decode(item) for item in data["marks"]]
        if marks[0].fish or sum(m.fish for m in marks) < 2:
            raise ValueError
    except (ValueError, TypeError, KeyError, OverflowError) as exc:
        raise NavigationError("环池路线损坏或画面配置不符，请重新采集。") from exc
    digest = hashlib.sha256(raw).hexdigest()
    if require_walk and read_json(path.with_suffix(".walk.json")) != digest:
        raise NavigationError("当前路线还没有完整试走，请先选择「只走不钓」。")
    return marks, digest


class PondRing:
    def __init__(self, runtime, adapter, vision, path=ROUTE):
        self.rt, self.input, self.vision = runtime, adapter, vision
        self.path = path
        self.profile = str(runtime.display_profile)
        self.index = 0
        self.station = 0
        self.finished = False
        self.marks = []
        self.generation = adapter.generation

    def check(self):
        self.input.check()
        if self.rt.stopped or self.input.generation != self.generation or not self.input.foreground():
            raise NavigationError("环池中断或窗口焦点变化，请回到起点后重启。")

    def idle(self, frame):
        return (self.vision.is_tool_visible(frame) and self.vision.is_fishing_rod_equipped(frame)
                and not is_cast_line_active(self.vision, frame) and not has_fishing_blocking_popup_cue(frame))

    def record(self):
        self.rt.log("手持鱼竿、最大俯视。F6 起点/过渡，F7 面水钓点，回到起点原朝向按 F8 保存。")
        last = set()
        deadline = task_time.monotonic() + 900
        while task_time.monotonic() < deadline:
            self.check()
            down = {k for k in HOTKEYS if self.input.user32.GetAsyncKeyState(k) & 0x8000}
            pressed, last = down - last, down
            if len(pressed) != 1 or len(down) != 1:
                self.rt.sleep(.06)
                continue
            key = pressed.pop()
            frame = self.rt.capture()
            self.check()
            if not self.idle(frame):
                self.rt.log("请持竿站定并关闭弹窗后重新标记。")
                continue
            mark = extract(frame, key == 0x76)
            if mark is None or (not self.marks and key != 0x75):
                self.rt.log("请先在地标清晰处按 F6 标起点。")
                continue
            if self.marks:
                delta = locate(mark, self.marks[-1])
                if delta is None:
                    self.rt.log("与上个点重叠不足，退回一些或减小转角，按 F6 补点。")
                    continue
            if key == 0x77:
                home = locate(self.marks[0], mark)
                if (sum(m.fish for m in self.marks) < 2 or not home or not home.arrived
                        or locate(self.marks[0], self.marks[-1]) is None):
                    self.rt.log("需至少两个钓点，并回到起点原朝向；必要时补 F6 过渡点。")
                    continue
                self.check()
                write_json(self.path, {"version": 1, "profile": self.profile,
                                       "marks": [m.encode() for m in self.marks]})
                self.rt.log(f"已保存环池路线：{len(self.marks)} 点，{sum(m.fish for m in self.marks)} 个钓点。请先试走。")
                return True
            if len(self.marks) >= MAX_POINTS:
                raise NavigationError("环池标记达到上限，未覆盖原路线。")
            if self.marks and delta.arrived:
                self.rt.log("与上一标记太近，请移步或转向后再标记。")
                continue
            self.marks.append(mark)
            label = "钓点" if mark.fish else "过渡点"
            self.rt.log(f"环池 #{len(self.marks)} {label}已记录。")
        raise NavigationError("环池采集超时，原路线未变。")

    def approach(self, target, *, start=False):
        confirmed = 0
        best, stuck = math.inf, 0
        for _ in range(28):
            self.check()
            frame = self.rt.capture()
            if not self.idle(frame):
                raise NavigationError("未确认空闲持竿状态，停止环池移动。")
            delta = locate(target, extract(frame))
            self.check()
            if delta is None or (start and not delta.arrived):
                raise NavigationError(f"无法确认环池位置 #{self.index+1}，请检查起点、缩放与朝向。")
            if delta.arrived:
                confirmed += 1
                if confirmed == 2:
                    return frame
                self.rt.sleep(.12)
                continue
            confirmed = 0
            score = math.hypot(delta.dx, delta.dy) + 4*abs(delta.yaw)
            if score < best - 4:
                best, stuck = score, 0
            else:
                stuck += 1
                if stuck >= 4:
                    raise NavigationError("环池移动没有进展，停止以免撞墙。")
            if abs(delta.yaw) > 5:
                dx = int(np.clip(round(delta.yaw*5), -100, 100))
                if not relative_camera(self.rt.controller, dx, 0):
                    raise NavigationError("环池转镜失败。")
            else:
                if abs(delta.dx) >= abs(delta.dy):
                    key = "right" if delta.dx > 0 else "left"
                else:
                    key = "backward" if delta.dy > 0 else "forward"
                try:
                    self.input.key_down(key)
                    self.input.wait(min(.15, max(.045, score/1500)), restore=False)
                finally:
                    self.input.release()
            self.rt.sleep(.16)
        raise NavigationError("环池单段移动超限。")

    def begin(self, mode):
        if mode == "record":
            return self.record()
        if mode not in ("walk", "fish"):
            raise NavigationError("未知环池模式。")
        self.marks, digest = load(self.path, self.profile, mode == "fish")
        if mode == "walk":
            # A failed repeat walk must not leave an old success receipt active.
            write_json(self.path.with_suffix(".walk.json"), None)
        self.approach(self.marks[0], start=True)
        self.index = 1
        if mode == "walk":
            while self.next_station() is not None:
                pass
            self.check()
            write_json(self.path.with_suffix(".walk.json"), digest)
            self.rt.log("试走已回到起点，可切换到走钓一圈。")
        return True

    def detect(self, frame, detector, tracker):
        water = forward_water(frame)
        if water is None:
            return []
        return detector(frame, ocean_mask=water, tracker=tracker)

    def find_target(self, frame, detect):
        # Only look ahead, inside the strip the operator faced when teaching.
        # The locked aim camera has a different projection; do not crop its frames.
        previous = []
        for attempt in range(3):
            self.check()
            if attempt:
                self.rt.sleep(.12)
                frame = self.rt.capture()
            if not self.idle(frame):
                raise NavigationError("环池搜鱼时持竿状态变化。")
            fishes = [f for f in detect(frame) if 320 <= f.cx <= 960 and 100 <= f.cy <= 410]
            self.check()
            for fish in fishes:
                if any(math.hypot(fish.cx-p.cx, fish.cy-p.cy) < 55 for p in previous):
                    return fish
            previous = fishes
        return None

    def next_station(self):
        self.input.release()
        self.rt.sleep(.35)
        if self.station:
            # Do not move after a cast if the camera did not settle back at this stop.
            self.approach(self.marks[self.index-1], start=True)
        while self.index <= len(self.marks):
            mark = self.marks[self.index % len(self.marks)]
            frame = self.approach(mark)
            self.index += 1
            if mark.fish:
                self.station += 1
                self.rt.log(f"环池到达钓点 {self.station}。")
                return frame
        self.finished = True
        self.rt.log(f"环池已回到起点，巡过 {self.station} 个钓点。")
        return None
