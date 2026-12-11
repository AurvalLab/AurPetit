"""Unit tests for vendored OC-SORT tracker, simple-pid servo, and Phase A aiming integration."""
from __future__ import annotations

import math
import sys
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AGENT_DIR = ROOT / "agent"
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

import coastal_vision as cv_mod
from ocsort_tracker import KalmanBoxTracker, OcSortFishTracker
from simple_pid import PID


class TestOcSortAndSimplePid(unittest.TestCase):
    def test_ocsort_kalman_oru_freeze_and_unfreeze_recovers_velocity(self) -> None:
        """OC-SORT ORU must freeze during occlusion gaps and unfreeze smoothly on re-observation."""
        trk = KalmanBoxTracker([100.0, 200.0, 160.0, 260.0], delta_t=3)
        trk.update([100.0, 200.0, 160.0, 260.0])
        for step in range(1, 4):
            trk.predict()
            trk.update([100.0 + 15.0 * step, 200.0 + 5.0 * step, 160.0 + 15.0 * step, 260.0 + 5.0 * step])

        # 2 frames of occlusion -> freeze must capture state
        for _ in range(2):
            trk.predict()
            trk.update(None)
        self.assertIsNotNone(trk.kf.attr_saved)
        self.assertFalse(trk.kf.observed)

        # Re-observation at step 6 -> unfreeze replays virtual linear trajectory
        trk.predict()
        trk.update([100.0 + 15.0 * 6, 200.0 + 5.0 * 6, 160.0 + 15.0 * 6, 260.0 + 5.0 * 6])
        self.assertIsNone(trk.kf.attr_saved)
        self.assertTrue(trk.kf.observed)
        vx_step = float(trk.kf.x[4, 0])
        vy_step = float(trk.kf.x[5, 0])
        self.assertAlmostEqual(vx_step, 15.0, delta=2.5)
        self.assertAlmostEqual(vy_step, 5.0, delta=2.0)

    def test_ocsort_fish_tracker_suppresses_jitter_and_decays_on_long_gap(self) -> None:
        """Timestamp-aware wrapper must estimate clean px/s velocity under +-8px jitter and decay when stale."""
        tracker = OcSortFishTracker(delta_t=3, max_speed_px_s=220.0)
        t0 = 100.0
        dt = 0.16
        true_vx, true_vy = 80.0, -25.0
        jitter = [0.0, 7.0, -6.0, 8.0, -7.0, 5.0, -5.0, 4.0]
        cx, cy, vx, vy = 0.0, 0.0, 0.0, 0.0
        for i, j in enumerate(jitter):
            t = t0 + i * dt
            x = 300.0 + true_vx * i * dt + j
            y = 320.0 + true_vy * i * dt - j * 0.5
            box = (int(x - 30), int(y - 30), 60, 60)
            cx, cy, vx, vy = tracker.step(t, (x, y, box))
        self.assertGreaterEqual(tracker.vel_samples, 3)
        self.assertAlmostEqual(vx, true_vx, delta=25.0)
        self.assertAlmostEqual(vy, true_vy, delta=20.0)

        # After a long 1.8s gap without detections, velocity must decay cleanly toward zero.
        _, _, vx_late, vy_late = tracker.step(t0 + len(jitter) * dt + 1.8, None)
        self.assertLess(math.hypot(vx_late, vy_late), 12.0)

    def test_simple_pid_zero_derivative_kick_and_monotonic_integrator_convergence(self) -> None:
        """simple-pid must avoid derivative kick on setpoint jumps and converge without overshoot."""
        pid = PID(
            Kp=0.72,
            Ki=0.0,
            Kd=0.015,
            setpoint=500.0,
            sample_time=None,
            output_limits=(-150.0, 150.0),
            differential_on_measurement=True,
        )
        # First call at pos=300: setpoint jump should produce zero D term.
        u0 = pid(300.0, dt=0.16)
        self.assertAlmostEqual(pid.components[2], 0.0, places=6)
        self.assertGreater(u0, 100.0)

        # Simulate integrator plant with 1.30x gain overestimate (hardest overshoot case)
        pos = 300.0
        max_pos = pos
        for _ in range(12):
            u = pid(pos, dt=0.16)
            pos += u * 1.30
            max_pos = max(max_pos, pos)
        # Must settle tightly around 500 without wild overshoot (< 8 px overshoot max)
        self.assertLess(max_pos - 500.0, 8.0)
        self.assertAlmostEqual(pos, 500.0, delta=2.0)

    def test_aim_and_cast_reticle_reanchors_across_large_camera_pan_and_ocsort_occlusion(self) -> None:
        """Holding LMB can pan fish by 367 px (>210 px); strict coastal mode must re-anchor and lock hit."""
        pre_fish = cv_mod.FishShadow(
            cx=180.0, cy=336.0, area_px=2400, peak_contrast=82.0, box=(145, 301, 70, 70),
            dist_to_player=460.0, is_gold=False, source="ai_fish",
        )
        # On locked aiming camera, fish appears 367 px away at (540, 408) swimming right (+12 px/frame).
        # Frame 0: visible at (540, 408); Frame 1: visible at (552, 408);
        # Frame 2: occluded by approaching reticle ([]); Frame 3: reticle lands on fish -> solid hit!
        det_seq = [
            [cv_mod.FishShadow(cx=540.0, cy=408.0, area_px=2400, peak_contrast=78.0, box=(505, 373, 70, 70), dist_to_player=110.0, source="ai_fish")],
            [cv_mod.FishShadow(cx=552.0, cy=408.0, area_px=2400, peak_contrast=76.0, box=(517, 373, 70, 70), dist_to_player=100.0, source="ai_fish")],
            [],
            [],
        ]
        det_idx = {"i": 0}
        ret_pos = {"x": 420.0, "y": 408.0}
        moves: list[tuple[int, int]] = []
        clock = {"t": 100.0}

        def _mono() -> float:
            clock["t"] += 0.16
            return clock["t"]

        def _fake_rel_cam(_ctrl, dx: int, dy: int) -> bool:
            moves.append((dx, dy))
            ret_pos["x"] += dx / 3.2
            ret_pos["y"] += dy / 3.2
            return True

        def _fake_reticle(_coastal, _rt, _img, hint_xy=None):
            fish_x = 540.0 + 12.0 * min(det_idx["i"], 3)
            dist = math.hypot(ret_pos["x"] - fish_x, ret_pos["y"] - 408.0)
            state = "hit" if dist <= 45.0 else "miss"
            return cv_mod.CastReticle(
                cx=int(round(ret_pos["x"])),
                cy=int(round(ret_pos["y"])),
                state=state,
                score=0.95,
                coverage=0.95 if state == "hit" else 0.45,
                transitions=0 if state == "hit" else 6,
                inner_bright=210,
            )

        def _fake_det(_frame):
            i = min(det_idx["i"], len(det_seq) - 1)
            det_idx["i"] += 1
            return det_seq[i]

        class _Rt:
            stopped = False
            controller = SimpleNamespace()
            capture_vertical_scale = 1.0

            def capture(self):
                return np.zeros((720, 1280, 3), dtype=np.uint8)

            def sleep(self, _s):
                pass

            def log(self, _m, **_kw):
                pass

            def find_text(self, *_a, **_kw):
                return None

        class _Adapter:
            def release(self):
                pass

            def check(self):
                pass

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=_fake_reticle),
            patch("navigation.controller.relative_camera", side_effect=_fake_rel_cam),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono),
        ):
            res = cv_mod.aim_and_cast_reticle(
                _Rt(),
                _Adapter(),
                SimpleNamespace(),
                SimpleNamespace(tool_tab_ready=False),
                mode="strict",
                initial_target=pre_fish,
                ocean_side="left",
                fish_detector=_fake_det,
                timeout_s=5.0,
            )

        self.assertEqual(res.status, "hit_cast")
        self.assertIsNotNone(res.drop_xy)
        assert res.drop_xy is not None
        # Reticle must move right toward the re-anchored fish at x~552+, NOT left toward stale x=180!
        self.assertGreater(res.drop_xy[0], 500)
        self.assertTrue(all(dx > 0 for dx, _ in moves))

    def test_pan_reanchor_respects_gold_only_guardrail(self) -> None:
        """When pursuing a gold target, a distant ordinary fish (300 px away) must NOT steal lock."""
        pre_gold = cv_mod.FishShadow(
            cx=200.0, cy=300.0, area_px=2400, peak_contrast=85.0, box=(165, 265, 70, 70),
            dist_to_player=450.0, is_gold=True, source="ai_gold",
        )
        ordinary_far = cv_mod.FishShadow(
            cx=520.0, cy=300.0, area_px=2400, peak_contrast=85.0, box=(485, 265, 70, 70),
            dist_to_player=170.0, is_gold=False, source="ai_fish",
        )
        ret_pos = {"x": 360.0, "y": 300.0}
        moves: list[tuple[int, int]] = []
        clock = {"t": 200.0}

        def _mono() -> float:
            clock["t"] += 0.25
            return clock["t"]

        def _fake_rel_cam(_ctrl, dx: int, dy: int) -> bool:
            moves.append((dx, dy))
            return True

        def _fake_reticle(_coastal, _rt, _img, hint_xy=None):
            return cv_mod.CastReticle(cx=int(ret_pos["x"]), cy=int(ret_pos["y"]), state="miss", score=0.9, coverage=0.4, transitions=6, inner_bright=140)

        class _Rt:
            stopped = False
            controller = SimpleNamespace()
            capture_vertical_scale = 1.0

            def capture(self):
                return np.zeros((720, 1280, 3), dtype=np.uint8)

            def sleep(self, _s):
                pass

            def log(self, _m, **_kw):
                pass

            def find_text(self, *_a, **_kw):
                return None

        class _Adapter:
            def release(self):
                pass

            def check(self):
                pass

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=_fake_reticle),
            patch("navigation.controller.relative_camera", side_effect=_fake_rel_cam),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono),
        ):
            res = cv_mod.aim_and_cast_reticle(
                _Rt(),
                _Adapter(),
                SimpleNamespace(),
                SimpleNamespace(tool_tab_ready=False),
                mode="strict",
                initial_target=pre_gold,
                ocean_side="left",
                target_quality="gold_only",
                fish_detector=lambda _f: [ordinary_far],
                timeout_s=1.2,
            )

        self.assertNotEqual(res.status, "hit_cast")
        # First servo step must steer LEFT toward pre_gold (x=200), NEVER right toward ordinary_far (x=520)
        self.assertTrue(len(moves) > 0 and moves[0][0] < 0)

    def test_coastal_solid_hit_settle_confirm_catches_inertia_overshoot_and_recovers(self) -> None:
        """After a fast approach step, 95ms settle check must reject inertia overshoot and pull back into hit."""
        fish = cv_mod.FishShadow(
            cx=520.0, cy=340.0, area_px=2400, peak_contrast=86.0, box=(485, 305, 70, 70),
            dist_to_player=160.0, is_gold=False, source="ai_fish",
        )
        # Frame 0: miss at x=300 (dist=220 -> fast step >= 85 counts)
        # Frame 1: momentary hit at x=505 while still gliding
        # Settle frame (+95ms, zero mouse input): inertia carried reticle past fish to x=590 (`miss`)!
        # Next loop iteration: reticle gently pulls back LEFT toward x=520
        # Frame 2: hit at x=528
        # Settle frame (+95ms): remains solid hit at x=524 -> releases cleanly!
        ret_seq = iter([
            cv_mod.CastReticle("miss", 300, 340, 0.90, 0.40, 12, 110),
            cv_mod.CastReticle("hit", 505, 340, 0.96, 0.95, 0, 200),
            cv_mod.CastReticle("miss", 590, 340, 0.90, 0.42, 10, 115),
            cv_mod.CastReticle("hit", 528, 340, 0.96, 0.96, 0, 202),
            cv_mod.CastReticle("hit", 524, 340, 0.97, 0.98, 0, 205),
        ])
        moves: list[tuple[int, int]] = []
        sleeps: list[float] = []
        clock = {"t": 300.0}

        def _mono() -> float:
            clock["t"] += 0.12
            return clock["t"]

        class _Rt:
            stopped = False
            controller = SimpleNamespace()
            capture_vertical_scale = 1.0

            def capture(self):
                return np.zeros((720, 1280, 3), dtype=np.uint8)

            def sleep(self, s):
                sleeps.append(float(s))

            def log(self, _m, **_kw):
                pass

            def find_text(self, *_a, **_kw):
                return None

        class _Adapter:
            def release(self):
                pass

            def check(self):
                pass

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=lambda *_a, **_kw: next(ret_seq, None)),
            patch("navigation.controller.relative_camera", side_effect=lambda _c, dx, dy: (moves.append((dx, dy)), True)[1]),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono),
        ):
            res = cv_mod.aim_and_cast_reticle(
                _Rt(),
                _Adapter(),
                SimpleNamespace(),
                SimpleNamespace(tool_tab_ready=False),
                mode="strict",
                initial_target=fish,
                ocean_side="left",
                fish_detector=lambda _f: [fish],
                timeout_s=5.0,
            )

        self.assertEqual(res.status, "hit_cast")
        self.assertEqual(res.drop_xy, (528, 340))
        # Move 0 approached right (+dx), 55ms settle detected overshoot at 590, Move 1 gently micro-glided left (<=75 counts)
        # and released IMMEDIATELY on hit@528 with zero extra wait!
        self.assertEqual(len(moves), 2)
        self.assertGreater(moves[0][0], 0)
        self.assertLess(moves[1][0], 0)
        self.assertLessEqual(abs(moves[1][0]), 75)
        self.assertIn(0.055, sleeps)
        self.assertIn(0.032, sleeps)

    def test_moving_fish_relocks_instead_of_blind_micro_sweep(self) -> None:
        """If a fast swimming fish jumps 160px away mid-aim (060617-04 case), relock immediately instead of micro-probing."""
        fish_start = cv_mod.FishShadow(
            cx=950.0, cy=344.0, area_px=3500, peak_contrast=84.0, box=(915, 309, 70, 70),
            dist_to_player=320.0, is_gold=False, source="ai_fish",
        )
        # Fish swims 165px up-left to (816, 270) — exceeds `_fish_tracking_radius` (~100px)
        fish_moved = cv_mod.FishShadow(
            cx=816.0, cy=270.0, area_px=3500, peak_contrast=84.0, box=(781, 235, 70, 70),
            dist_to_player=240.0, is_gold=False, source="ai_fish",
        )
        det_seq = iter([[fish_start], [fish_moved], [fish_moved]])
        ret_seq = iter([
            cv_mod.CastReticle("miss", 900, 344, 0.90, 0.42, 12, 110),
            cv_mod.CastReticle("miss", 940, 344, 0.90, 0.42, 12, 110),
            cv_mod.CastReticle("hit", 820, 275, 0.96, 0.96, 0, 200),
        ])
        moves: list[tuple[int, int]] = []
        clock = {"t": 400.0}

        def _mono() -> float:
            clock["t"] += 0.16
            return clock["t"]

        class _Rt:
            stopped = False
            controller = SimpleNamespace()
            capture_vertical_scale = 1.0

            def capture(self):
                return np.zeros((720, 1280, 3), dtype=np.uint8)

            def sleep(self, _s):
                pass

            def log(self, _m, **_kw):
                pass

            def find_text(self, *_a, **_kw):
                return None

        class _Adapter:
            def release(self):
                pass

            def check(self):
                pass

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=lambda *_a, **_kw: next(ret_seq, None)),
            patch("navigation.controller.relative_camera", side_effect=lambda _c, dx, dy: (moves.append((dx, dy)), True)[1]),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono),
        ):
            res = cv_mod.aim_and_cast_reticle(
                _Rt(),
                _Adapter(),
                SimpleNamespace(),
                SimpleNamespace(tool_tab_ready=False),
                mode="strict",
                initial_target=fish_start,
                ocean_side="right",
                fish_detector=lambda _f: next(det_seq, [fish_moved]),
                timeout_s=5.0,
            )

        self.assertEqual(res.status, "hit_cast")
        self.assertEqual(res.drop_xy, (820, 275))
        # Move 1 must immediately steer UP-LEFT (dx < 0, dy < 0) toward relocked fish at (816, 270)!
        self.assertEqual(len(moves), 2)
        self.assertLess(moves[1][0], 0)
        self.assertLess(moves[1][1], 0)

    def test_coastal_tail_micro_lead_nudges_forward_and_rolls_back_if_slipped(self) -> None:
        """Strictly gated coastal tail-to-nose micro-lead (<=65 counts) nudges forward along velocity and rolls back on miss."""
        def _mk_fish(x: float) -> cv_mod.FishShadow:
            return cv_mod.FishShadow(
                cx=x, cy=340.0, area_px=2400, peak_contrast=85.0, box=(int(x - 35), 305, 70, 70),
                dist_to_player=220.0, is_gold=False, source="ai_fish",
            )

        # Case 1: Fish swims steadily +x (480 -> 502 -> 524, ~140 px/s); reticle locks behind at x=495 (along_v < -6)
        # -> triggers 1 bounded heading micro-lead (<=65 counts) to x=516 and releases on confirmed solid hit!
        tracker = cv_mod.CoastalAdaptiveTracker()
        tracker.reticle_gain_x = 3.2
        tracker.reticle_gain_y = 3.2
        fish_seq_1 = iter([[_mk_fish(480)], [_mk_fish(502)], [_mk_fish(524)]])
        ret_seq_1 = iter([
            cv_mod.CastReticle("miss", 420, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("miss", 455, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("miss", 480, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("hit", 495, 340, 0.96, 0.96, 0, 200),
            cv_mod.CastReticle("hit", 516, 340, 0.96, 0.97, 0, 205),
        ])
        moves_1: list[tuple[int, int]] = []
        clock_1 = {"t": 500.0}

        def _mono_1() -> float:
            clock_1["t"] += 0.16
            return clock_1["t"]

        class _Rt:
            stopped = False
            controller = SimpleNamespace()
            capture_vertical_scale = 1.0

            def capture(self):
                return np.zeros((720, 1280, 3), dtype=np.uint8)

            def sleep(self, _s):
                pass

            def log(self, _m, **_kw):
                pass

            def find_text(self, *_a, **_kw):
                return None

        class _Adapter:
            def release(self):
                pass

            def check(self):
                pass

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=lambda *_a, **_kw: next(ret_seq_1, None)),
            patch("navigation.controller.relative_camera", side_effect=lambda _c, dx, dy: (moves_1.append((dx, dy)), True)[1]),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono_1),
        ):
            res_1 = cv_mod.aim_and_cast_reticle(
                _Rt(), _Adapter(), SimpleNamespace(), SimpleNamespace(tool_tab_ready=False),
                mode="strict", initial_target=_mk_fish(480), ocean_side="left",
                tracker=tracker, fish_detector=lambda _f: next(fish_seq_1, [_mk_fish(524)]),
                timeout_s=5.0,
            )

        self.assertEqual(res_1.status, "hit_cast")
        self.assertEqual(res_1.drop_xy, (516, 340))
        self.assertEqual(len(moves_1), 4)
        self.assertGreater(moves_1[-1][0], 0)
        self.assertLessEqual(abs(moves_1[-1][0]), 65)

        # Case 2: If the micro-lead slips off solid (`miss`), immediately rolls back `(-ndx, -ndy)` and casts on solid!
        fish_seq_2 = iter([[_mk_fish(480)], [_mk_fish(502)], [_mk_fish(524)]])
        ret_seq_2 = iter([
            cv_mod.CastReticle("miss", 420, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("miss", 455, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("miss", 480, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("hit", 495, 340, 0.96, 0.96, 0, 200),
            cv_mod.CastReticle("miss", 520, 340, 0.90, 0.45, 12, 110),
            cv_mod.CastReticle("hit", 495, 340, 0.96, 0.96, 0, 200),
        ])
        moves_2: list[tuple[int, int]] = []
        clock_2 = {"t": 600.0}

        def _mono_2() -> float:
            clock_2["t"] += 0.16
            return clock_2["t"]

        with (
            patch.object(cv_mod, "detect_runtime_reticle", side_effect=lambda *_a, **_kw: next(ret_seq_2, None)),
            patch("navigation.controller.relative_camera", side_effect=lambda _c, dx, dy: (moves_2.append((dx, dy)), True)[1]),
            patch("fishing_vision.set_left_hold", return_value=True),
            patch("task_control.task_time.monotonic", side_effect=_mono_2),
        ):
            res_2 = cv_mod.aim_and_cast_reticle(
                _Rt(), _Adapter(), SimpleNamespace(), SimpleNamespace(tool_tab_ready=False),
                mode="strict", initial_target=_mk_fish(480), ocean_side="left",
                tracker=tracker, fish_detector=lambda _f: next(fish_seq_2, [_mk_fish(524)]),
                timeout_s=5.0,
            )

        self.assertEqual(res_2.status, "hit_cast")
        self.assertEqual(res_2.drop_xy, (495, 340))
        self.assertEqual(moves_2[-1], (-moves_2[-2][0], -moves_2[-2][1]))

    def test_reel_loop_ignores_single_frame_pre_red_glint_and_cools_down_rod_occluded(self) -> None:
        """Single-frame orange-red glint must NOT break hold, and false rod_occluded must cool down for 8s."""
        import fishing_vision as fv_mod

        # 1. Pre-red orange-red transition line (H=7, S=165, V=220) must be rejected by detect_red_line.
        if hasattr(cv_mod.cv2, "cvtColor"):
            pre_red = np.full((720, 1280, 3), (140, 120, 45), dtype=np.uint8)
            pre_bgr = tuple(int(x) for x in cv_mod.cv2.cvtColor(np.uint8([[[7, 165, 220]]]), cv_mod.cv2.COLOR_HSV2BGR)[0, 0])
            cv_mod.cv2.line(pre_red, (480, 380), (650, 270), pre_bgr, thickness=3, lineType=cv_mod.cv2.LINE_AA)
            self.assertIsNone(fv_mod.FishingVision.detect_red_line(pre_red))

        # 2. Single-frame red glint at t=1.50s must NOT release LMB; false rod_occluded at t>=5.0s must cool down 8s.
        now_box = {"t": 0.0}
        events: list[tuple[float, str]] = []
        red_glint_fired = {"done": False}
        dismiss_calls = {"n": 0}

        class _Adapter:
            def __init__(self):
                self.buttons: set[int] = set()
                self.controller = None

            def window_alive(self) -> bool:
                return True

            def foreground(self) -> bool:
                return True

            def capturable(self) -> bool:
                return True

            def mouse_down(self, btn: int) -> bool:
                self.buttons.add(btn)
                events.append((now_box["t"], "down"))
                return True

            def release_mouse(self, btn: int) -> bool:
                self.buttons.discard(btn)
                events.append((now_box["t"], "up"))
                return True

        def _detect_red(_f, region=None):
            if not red_glint_fired["done"] and now_box["t"] >= 1.50:
                red_glint_fired["done"] = True
                return (520, 300, 680, 380)  # Single transient frame only!
            return None

        vision = SimpleNamespace(
            tool_tab_ready=True,
            rod_action_ready=True,
            is_tool_visible=lambda _f: now_box["t"] >= 9.0,
            is_fishing_rod_equipped=lambda _f: now_box["t"] >= 9.0,
            is_fishing_rod_active=lambda _f: False,  # Simulates temporarily occluded rod icon
            detect_red_line=_detect_red,
        )

        def _dismiss(_f) -> bool:
            dismiss_calls["n"] += 1
            return False

        def _sleep(sec: float) -> bool:
            now_box["t"] += sec
            return True

        res = fv_mod.run_reel_loop(
            _Adapter(),
            vision,
            capture_frame=lambda: np.full((720, 1280, 3), (120, 90, 30), dtype=np.uint8),
            sleep_fn=_sleep,
            is_stopped=lambda: False,
            now_fn=lambda: now_box["t"],
            reel_timeout=15.0,
            hdr_guard=False,
            dismiss_blocking_popup=_dismiss,
        )
        self.assertEqual(res.outcome, "caught")
        self.assertEqual(res.red_events, 0)
        # Side-view reeling normally hides the bottom-right HUD, so hidden rod never triggers false popup interrupts.
        self.assertEqual(dismiss_calls["n"], 0)


if __name__ == "__main__":
    unittest.main()
