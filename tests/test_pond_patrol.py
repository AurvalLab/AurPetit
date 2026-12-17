"""Offline patrol tests. All images and inputs here are synthetic."""
import json
import math
from types import SimpleNamespace as NS
import unittest
from unittest.mock import Mock, patch

import numpy as np
from tests._support import ROOT, ensure_runtime_stubs

ensure_runtime_stubs()

import pond_patrol as pp
from pond_patrol import cv2, NavigationError, PondPatrol, inspect_bank, steer

GRASS = (10, 195, 151)
WATER = (48, 141, 5)


def straight(edge=292):
    view = np.full((720, 1280, 3), GRASS, np.uint8)
    view[110:edge] = WATER
    return view


def rig():
    rt = Mock(stopped=False)
    adapter = Mock(generation=0)
    adapter.foreground.return_value = True
    patrol = PondPatrol(rt, adapter, Mock())
    patrol.idle = Mock(return_value=True)
    return patrol


@unittest.skipUnless(hasattr(cv2, "phaseCorrelate"), "requires OpenCV")
class PatrolTests(unittest.TestCase):
    def test_hat_is_not_a_grass_divider(self):
        for edge in (320, 352, 390):
            view = straight(edge)
            cv2.ellipse(view, (640, 380), (52, 82), 0, 0, 360, (128, 120, 155), -1)
            bank = inspect_bank(view)
            self.assertIsNotNone(bank)
            self.assertFalse(bank.divider)
            self.assertEqual(steer(bank)[0], "backward" if edge > 333 else "right")

    def test_water_behind_camera_only_recovery(self):
        r = rig()
        behind = np.full_like(straight(), GRASS)
        behind[530:] = WATER
        r.rt.capture.side_effect = [behind, behind, behind, behind, straight(419)]
        with patch.object(pp, "relative_camera", return_value=True) as turn:
            self.assertTrue(r.begin("patrol_fish"))
            self.assertEqual(turn.call_count, 9)
        r.input.key_down.assert_not_called()

    def test_pond_fallback_stays_in_water_mask(self):
        r = rig()
        detect = Mock(side_effect=[[], ["shadow"]])
        self.assertEqual(r.detect(straight(), detect, None), ["shadow"])
        self.assertFalse(detect.call_args.kwargs["use_ai"])
        self.assertIs(detect.call_args.kwargs["ocean_mask"], detect.call_args_list[0].kwargs["ocean_mask"])

    def test_close_bank_with_avatar_occluding_edge(self):
        view = straight(420)
        cv2.ellipse(view, (640, 380), (52, 82), 0, 0, 360, (128, 120, 155), -1)
        bank = inspect_bank(view)
        self.assertIsNotNone(bank)
        self.assertFalse(bank.divider)
        self.assertEqual(steer(bank)[0], "backward")
        view[475:570, 540:740] = WATER
        with self.assertRaises(NavigationError):
            steer(inspect_bank(view))

    def test_straight_and_distance(self):
        for y, expected in [(204, "forward"), (291, "right"), (350, "backward")]:
            self.assertEqual(steer(inspect_bank(straight(y)))[0], expected)

    def test_divider_and_missing_bank(self):
        view = straight()
        view[:, 590:690] = GRASS
        b = inspect_bank(view)
        self.assertTrue(b.divider)
        self.assertEqual(steer(b), ("right", .085))
        view[:, 540:] = GRASS
        self.assertIsNone(inspect_bank(view))
        self.assertIsNone(inspect_bank(np.full_like(view, WATER)))
        self.assertIsNone(inspect_bank(np.full_like(view, GRASS)))

    def test_elbow_turns_without_translation(self):
        view = straight()
        view[200:600, 760:950] = WATER
        key, amount = steer(inspect_bank(view))
        self.assertEqual(key, "turn")
        self.assertGreater(amount, 0)

    def test_blocked_corridor(self):
        view = straight()
        view[380:480, 690:830] = 0
        with self.assertRaises(NavigationError):
            steer(inspect_bank(view))

    def test_focus_and_idle_guards(self):
        r = rig()
        r.input.generation += 1
        with self.assertRaises(NavigationError):
            r.next_station()
        r.input.generation -= 1
        r.idle.return_value = False
        with self.assertRaises(NavigationError):
            r.next_station()
        r.input.key_down.assert_not_called()

    def test_no_blind_walk_or_motion_on_bad_start(self):
        r = rig()
        r.rt.capture.return_value = np.zeros_like(straight())
        with patch.object(pp, "relative_camera", return_value=True):
            with self.assertRaises(NavigationError):
                r.begin("patrol_walk")
        r.input.key_down.assert_not_called()

    def test_input_failure_releases_key(self):
        r = rig()
        r.station = 1
        r.rt.capture.return_value = straight()
        r.input.wait.side_effect = NavigationError("input lost")
        with self.assertRaisesRegex(NavigationError, "input lost"):
            r.next_station()
        self.assertEqual(r.input.release.call_count, 2)

    def test_stall_is_bounded(self):
        r = rig()
        r.station = 1
        r.rt.capture.return_value = straight()
        with self.assertRaisesRegex(NavigationError, "无法可靠跟踪岸边地标"):
            r.next_station()
        self.assertEqual(r.input.key_down.call_count, 3)

    def test_landmarks_on_upper_shore_when_lower_grass_is_plain(self):
        view = straight(248)
        rng = np.random.default_rng(8)
        for x, y in rng.integers([220, 285], [1070, 375], (350, 2)):
            cv2.circle(view, (int(x), int(y)), 4, (18, 99, 68), -1)
        moved = np.roll(view, -32, axis=1)
        reference = pp._landmarks(view)
        self.assertFalse(pp.side_progress(view, moved))
        self.assertEqual(pp._progress(reference, view, moved)[0], "moving")
        self.assertEqual(pp._progress(reference, view, view)[0], "static")
        self.assertEqual(pp._progress(reference, view, np.roll(view, 32, axis=1))[0], "reverse")

    def test_delayed_camera_scroll_does_not_require_another_keypress(self):
        r = rig()
        r.station = 1
        base = straight()
        rng = np.random.default_rng(223)
        for x, y in rng.integers([200, 330], [1080, 570], (250, 2)):
            cv2.circle(base, (int(x), int(y)), 4, (10, 110, 90), -1)
        step = np.roll(base, -33, axis=1)
        end = np.roll(base, -66, axis=1)
        r.rt.capture.side_effect = [base, base, step, step, step, end, end]
        self.assertIs(r.next_station(), end)
        self.assertEqual(r.input.key_down.call_count, 2)

    def test_deadline_no_move(self):
        r = rig()
        r.expired = lambda: True
        self.assertIsNone(r.next_station())
        self.assertTrue(r.finished)
        r.input.key_down.assert_not_called()

    def test_walk_timer_never_loads_route(self):
        r = rig()
        r.rt.capture.return_value = straight()
        with (patch.object(pp, "relative_camera", return_value=True),
              patch.object(pp.task_time, "monotonic", side_effect=[0, 61]),
              patch("pond_ring.load", side_effect=AssertionError("no route allowed"))):
            self.assertTrue(r.begin("patrol_walk"))
        r.input.key_down.assert_not_called()

    def test_clockwise_synthetic_loop_with_eight_pools(self):
        # Camera model: 400 px/s at 8.2 mouse counts/degree, no game attached.
        size = 1800
        y, x = np.indices((size, size), dtype=np.int32)
        x -= 900
        y -= 900
        world = np.full((size, size, 3), GRASS, np.uint8)
        rng = np.random.default_rng(111)
        for u, v in rng.integers(0, size, (3600, 2)):
            cv2.circle(world, (int(u), int(v)), int(rng.integers(2, 8)), (35, 140, 110), -1)
        d = np.hypot(np.maximum(abs(x)-345, 0), np.maximum(abs(y)-345, 0))
        water = (d >= 180) & (d <= 312) & (abs(abs(x)-221) > 32) & (abs(abs(y)-221) > 32)
        world[water] = WATER
        count, pools = cv2.connectedComponents(water.astype(np.uint8))
        self.assertEqual(count-1, 8)
        pos = np.array([0., -402.])
        yaw = 0.
        r = rig()
        seen = set()

        def capture():
            matrix = cv2.getRotationMatrix2D(tuple(pos+900), yaw, 1.)
            matrix[:, 2] += [640, 420]-pos-900
            frame = cv2.warpAffine(world, matrix, (1280, 720), borderValue=GRASS)
            cv2.ellipse(frame, (640, 422), (35, 64), 0, 0, 360, (128, 120, 155), -1)
            return frame

        def turn(controller, dx, dy):
            nonlocal yaw
            yaw += dx/8.2
            return True

        def step(seconds, restore):
            self.assertFalse(restore)
            key = r.input.key_down.call_args.args[0]
            rad = math.radians(yaw)
            delta = np.array([math.cos(rad), math.sin(rad)])
            if key != "right":
                delta = np.array([delta[1], -delta[0]])*(1 if key == "forward" else -1)
            pos[:] += delta*seconds*400
            self.assertLess(math.hypot(*np.maximum(abs(pos)-345, 0)), 180)

        r.input.wait.side_effect = step
        r.rt.capture.side_effect = capture
        with patch.object(pp, "relative_camera", side_effect=turn):
            r.begin("patrol_fish")
            for _ in range(70):
                frame = r.next_station()
                self.assertIsNotNone(frame)
                rad = math.radians(yaw)
                u, v = np.rint(pos+900+np.array([math.sin(rad), -math.cos(rad)])*170).astype(int)
                seen.add(pools[v, u])
                if yaw > 330 and pos[0] > 0:
                    break
        self.assertGreater(yaw, 330)
        self.assertLess(np.linalg.norm(pos-[0, -402]), 100)
        self.assertEqual(seen-{0}, set(range(1, 9)))


POND_WATER = (84, 76, 15)  # BGR, sampled pond hue rather than bright green.


class Integration(unittest.TestCase):
    def test_auto_task_does_not_depend_on_recording(self):
        tasks = json.loads((ROOT/"tasks/Fishing.json").read_text(encoding="utf8"))
        task = next(t for t in tasks["task"] if t["name"] == "fishing_pond_patrol")
        pipeline = json.loads((ROOT/"resource/pipeline/common.json").read_text(encoding="utf8"))
        node = pipeline[task["entry"]]
        self.assertEqual(node["custom_action"], "maapetit.coastal_fishing")
        self.assertEqual(node["custom_action_param"], {"patrol_mode": "patrol_walk"})
        cases = tasks["option"][task["option"][0]]["cases"]
        self.assertEqual([c["pipeline_override"][task["entry"]]["custom_action_param"]["patrol_mode"]
                          for c in cases], ["patrol_walk", "patrol_fish"])

    def setUp(self):
        from tests import test_fishing_custom_stop as support
        from action import coastal_fishing as cf
        from contextlib import ExitStack
        self.clock = support._FakeClock()
        self.adapter = support._FakeAdapter()
        self.rt = support._FakeRuntime(self.adapter, clock=self.clock)
        self.rt._frame[:] = GRASS
        self.rt._frame[:, 235:495] = POND_WATER
        self.adapter._down = Mock()
        self.action = cf.CoastalFishingAction()
        stack = ExitStack()
        self.addCleanup(stack.close)
        stub = stack.enter_context
        for name, obj in {
            "Runtime": self.rt, "FishingVision": support._FakeFishingVision(tool_visible_fn=lambda _: True),
            "FoodVision": support._FakeFoodVision(), "CoastalVision": support._FakeCoastalVision(),
            "DialogueDetector": support._FakeDialogueDetector(), "CoastalSampleCollector": support._FakeSampler(),
            "ensure_fishing_rod_equipped": True, "detect_incoming_call_popup": None, "is_idle_hud": True,
            "has_fishing_blocking_popup_cue": False, "try_bind_tracker_account": None,
        }.items():
            stub(patch.object(cf, name, return_value=obj))
        self.stats = stub(patch.object(cf, "FishingSessionTracker"))
        self.stats.return_value.fish_rarity = {}
        self.turn = stub(patch.object(cf, "relative_camera"))
        self.aim = stub(patch.object(cf, "aim_and_cast_reticle"))
        self.detect = stub(patch.object(cf, "detect_fish_shadows", return_value=[]))
        stub(patch.object(cf, "segment_open_ocean", side_effect=AssertionError))
        stub(patch.object(cf, "segment_coastal_scene", side_effect=AssertionError))
        stub(patch.object(self.action, "_scan_360_in_place", side_effect=AssertionError))
        stub(patch.object(self.action, "_pitch_to_top_down"))
        stub(patch("telemetry.record_task_metrics"))
        for mod in (cf, support.fishing_stop):
            stub(patch.object(mod, "task_time", self.clock))

    def run_action(self, mode="patrol_walk"):
        argv = NS(node_name="MaaPetit_PondPatrol", custom_action_param=json.dumps({"patrol_mode": mode}))
        return self.action.run.__wrapped__(self.action, NS(), argv)

    def test_dark_water_behind_not_cyan_grass_or_tree_shadows(self):
        from pond_coast import pond_water, pond_lane
        hsv = np.full((720, 1280, 3), (61, 150, 100), np.uint8)
        hsv[:260] = (72, 130, 140)
        hsv[70:330, 250:460] = (87, 182, 57)
        hsv[50:270, 850:1060] = (94, 146, 63)
        hsv[560:] = (95, 196, 35)
        frame = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
        water = pond_water(frame)
        self.assertFalse(water[:500].any())
        self.assertTrue(water[650, 640])
        from coastal_vision import plan_coastal_contour_2d
        plan = plan_coastal_contour_2d(pond_lane(frame, water), "left", desired_offset_px=145)
        self.assertLess(plan.bearing_deg, -65)

    def test_walk_timeout_releases_forward(self):
        self.adapter._down.side_effect = lambda key: self.clock.advance_active(60)
        self.assertTrue(self.run_action())
        self.adapter._down.assert_called_once_with(self.adapter.bindings["forward"])
        self.assertTrue(self.adapter.up_calls)
        self.assertGreaterEqual(self.adapter.released, 1)
        self.aim.assert_not_called()
        self.detect.assert_not_called()
        self.stats.assert_not_called()

    def test_no_water_never_walks_or_searches_sea(self):
        self.rt._frame[:] = GRASS
        self.assertFalse(self.run_action())
        self.assertEqual(self.turn.call_count, 7)
        self.adapter._down.assert_not_called()
        self.assertGreaterEqual(self.adapter.released, 1)

    def test_stationary_bank_uses_coastal_stall_guard(self):
        self.assertFalse(self.run_action())
        self.adapter._down.assert_called_once()
        self.assertIn("卡阻", self.rt.logs[-1])
        self.assertGreater(self.clock.monotonic(), 103)
        self.assertTrue(self.adapter.up_calls)

    def test_strict_pond_fishing(self):
        fish = NS(cx=400., cy=320., dist_to_player=260., area_px=120, box=(380,300,40,40),
                  source="cv", is_gold=False, peak_contrast=50.)
        self.detect.side_effect = lambda frame, **kw: [] if kw["use_ai"] else [fish]
        def cast(*args, **kw):
            self.assertEqual(kw["mode"], "strict")
            self.assertEqual(kw["fish_detector"](self.rt._frame), [fish])
            self.clock.advance_active(1200)
            return NS(status="cancelled", cancel_reason="duration_reached")
        self.aim.side_effect = cast
        with (patch.object(self.action, "_verify_fish_multi_angle", return_value=(fish, 0)) as verify,
              patch.object(self.action, "_ensure_stamina", return_value=(True, 0, self.rt._frame))):
            self.assertTrue(self.run_action("patrol_fish"))
        verify.assert_called_once()
        self.aim.assert_called_once()
        self.assertEqual(self.stats.return_value.finish.call_args.kwargs["meta"]["custom_max_duration_minutes"], 20)

    def test_pond_shadow_holes_and_mixed_detectors(self):
        from pond_coast import pond_fish, pond_water
        frame = self.rt._frame
        frame[240:450, 280:450] = (52, 44, 8)
        frame[310:335, 320:365] = (10, 9, 5)
        water = pond_water(frame)
        self.assertTrue(water[320, 340])
        bright = NS(cx=380., cy=170.)
        dark = NS(cx=340., cy=320.)
        detect = Mock(side_effect=[[bright], [NS(cx=381., cy=171.), dark, NS(cx=700., cy=370.)]])
        self.assertEqual(pond_fish(frame, detect, None, 665, water), [bright, dark])

    def test_wide_grass_fork_stays_on_inner_bank(self):
        from pond_coast import pond_water, pond_lane
        from coastal_vision import plan_coastal_contour_2d
        frame = self.rt._frame
        frame[200:380] = GRASS
        water = pond_water(frame)
        lane = pond_lane(frame, water)
        self.assertFalse(water[290, 420])
        self.assertTrue(lane[290, 420])
        self.assertFalse(lane[290, 640])
        plan = plan_coastal_contour_2d(lane, "left", desired_offset_px=100)
        self.assertLess(abs(plan.bearing_deg), 20)
        frame[:380] = GRASS
        self.assertFalse(pond_lane(frame, pond_water(frame))[290, 420])

    def test_pond_rechecks_after_one_shadow_miss(self):
        fish = NS(cx=400., cy=320., dist_to_player=260., is_gold=False)
        detector = Mock(side_effect=[[], [fish], [fish]])
        verified, yaw = self.action._verify_fish_multi_angle(
            self.rt, self.adapter, "left", fish, fish_detector=detector)
        self.assertIs(verified, fish)
        self.assertEqual(yaw, -40)
        self.assertEqual(detector.call_count, 3)

    def test_distant_fish_does_not_hide_nearby_fish(self):
        far = NS(cx=245., cy=160., dist_to_player=473., is_gold=False)
        near = NS(cx=380., cy=320., dist_to_player=278., is_gold=False)
        self.detect.return_value = [far, near]
        def verify(*args, **kwargs):
            self.assertIs(args[3], near)
            self.clock.advance_active(1200)
            return None, 0
        with (patch.object(self.action, "_verify_fish_multi_angle", side_effect=verify) as checked,
              patch.object(self.action, "_ensure_stamina", return_value=(True, 0, self.rt._frame))):
            self.assertTrue(self.run_action("patrol_fish"))
        checked.assert_called_once()
        self.adapter._down.assert_not_called()
        self.assertTrue(any("环池沿岸接近" in line for line in self.rt.logs))


    def test_divider_is_only_filled_for_navigation(self):
        from pond_coast import pond_lane, pond_water, pond_fish
        frame = self.rt._frame
        frame[280:350] = GRASS
        water = pond_water(frame)
        self.assertFalse(water[315, 360])
        self.assertTrue(pond_lane(frame, water)[315, 360])
        self.assertFalse(pond_fish(frame, Mock(return_value=[NS(cx=360, cy=315)]), None, 650))

    def test_coastal_engine_eight_pool_walk(self):
        # Closed-loop synthetic camera. Start facing water, not aligned with the bank.
        size = 1800
        y, x = np.indices((size, size), dtype=np.int32)
        x -= 900
        y -= 900
        world = np.full((size, size, 3), GRASS, np.uint8)
        rng = np.random.default_rng(111)
        for u, v in rng.integers(0, size, (3600, 2)):
            cv2.circle(world, (int(u), int(v)), int(rng.integers(2, 8)), (35, 140, 110), -1)
        d = np.hypot(np.maximum(abs(x)-345, 0), np.maximum(abs(y)-345, 0))
        water = (d >= 180) & (d <= 312) & (abs(abs(x)-221) > 32) & (abs(abs(y)-221) > 32)
        world[water] = POND_WATER
        count, pools = cv2.connectedComponents(water.astype(np.uint8))
        self.assertEqual(count-1, 8)
        pos = np.array([0., -402.])
        yaw = 0.
        seen = set()

        def capture():
            matrix = cv2.getRotationMatrix2D(tuple(pos+900), yaw, 1.)
            matrix[:, 2] += [640, 420]-pos-900
            frame = cv2.warpAffine(world, matrix, (1280, 720), borderValue=GRASS)
            cv2.ellipse(frame, (640, 422), (35, 64), 0, 0, 360, (128, 120, 155), -1)
            return frame

        def turn(controller, dx, dy):
            nonlocal yaw
            yaw += dx/8.2

        moving = False

        def hold(key):
            nonlocal moving
            self.assertEqual(key, self.adapter.bindings["forward"])
            moving = True

        def release(key):
            nonlocal moving
            moving = False

        def advance(seconds):
            self.clock.advance_active(seconds)
            if moving:
                rad = math.radians(yaw)
                pos[:] += np.array([math.sin(rad), -math.cos(rad)]) * seconds * 400
                self.assertLess(math.hypot(*np.maximum(abs(pos)-345, 0)), 180)
                fringe = pos + np.array([-math.cos(rad), -math.sin(rad)]) * 205 + 900
                seen.add(pools[round(fringe[1]), round(fringe[0])])
                if yaw > 430 and pos[0] >= 0 and pos[1] < -300:
                    self.clock.advance_active(60)
        self.rt.capture = capture
        self.rt.sleep = advance
        self.turn.side_effect = turn
        self.adapter._down.side_effect = hold
        self.adapter._up = release
        self.assertTrue(self.run_action(), self.rt.logs[-3:])
        self.assertEqual(seen-{0}, set(range(1,9)))
        self.assertGreater(yaw, 430)
        self.assertLess(np.linalg.norm(pos-[0, -402]), 100)
        self.aim.assert_not_called()
