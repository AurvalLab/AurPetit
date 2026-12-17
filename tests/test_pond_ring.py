"""Offline pond tests: real OpenCV transforms, never send desktop input."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace as NS
import unittest
from unittest.mock import Mock, patch

import numpy as np
from tests._support import ensure_runtime_stubs, ROOT

ensure_runtime_stubs()
import pond_ring as pond
from action import fishing
from coastal_vision import AimResult
from fishing_vision import ReelResult


def rig(path):
    rt = Mock(stopped=False, display_profile="test")
    adapter = Mock(generation=0)
    adapter.foreground.return_value = True
    ring = pond.PondRing(rt, adapter, Mock(), path)
    ring.idle = Mock(return_value=True)
    return ring


def features(seed=0, fish=False):
    rng = np.random.default_rng(seed)
    return pond.Mark(rng.uniform([175, 110], [1100, 595], (100, 2)).astype(np.float32),
                     rng.integers(0, 255, (100, 128)).astype(np.float32), fish)


@unittest.skipUnless(hasattr(pond.cv2, "SIFT_create"), "requires OpenCV")
class PondTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name)/"test.json"
        self.ring = rig(self.path)

    def test_real_extraction_translation_and_rotation(self):
        cv = pond.cv2
        image = np.zeros((720, 1280, 3), np.uint8)
        rng = np.random.default_rng(2)
        for x, y, radius in rng.integers([160, 105, 3], [1120, 610, 25], (280, 3)):
            cv.circle(image, (int(x), int(y)), int(radius), (200, 130, 20), -1)
        matrix = cv.getRotationMatrix2D((640, 420), -12, 1)
        matrix[:, 2] += [65, -35]
        live = cv.warpAffine(image, matrix, (1280, 720))
        target = pond.Mark.decode(pond.extract(image).encode())
        offset = pond.locate(target, pond.extract(live))
        self.assertAlmostEqual(offset.dx, 65, delta=2)
        self.assertAlmostEqual(offset.dy, -35, delta=2)
        self.assertAlmostEqual(offset.yaw, 12, delta=1)
        self.assertIsNone(pond.extract(np.zeros_like(image)))

    def test_lost_and_excessive_displacement(self):
        a, b = features(), features(3)
        self.assertIsNone(pond.locate(a, b))
        self.assertIsNone(pond.locate(a, pond.Mark(a.xy+350, a.descriptors)))

    def test_pond_component_not_adjacent_pool(self):
        image = np.zeros((720, 1280, 3), np.uint8)
        image[:] = (15, 210, 160)
        image[110:320, 400:860] = (130, 155, 15)
        image[110:320, 900:] = (130, 155, 15)
        water = pond.forward_water(image)
        self.assertEqual(water[200, 600], 255)
        self.assertEqual(water[200, 1000], 0)
        self.assertIsNone(pond.forward_water(np.zeros_like(image)))

    def test_record_walk_fish_and_invalidate_after_change(self):
        r = self.ring
        keys = iter([0x75, None, 0x76, None, 0x76, None, 0x77])
        def hotkey(k):
            if k == 0x75:
                self.key = next(keys)
            return 0x8000 if self.key == k else 0
        r.input.user32.GetAsyncKeyState.side_effect = hotkey
        a = features()
        def mark(_frame, fish):
            return pond.Mark(a.xy + np.float32([next(shifts), 0]), a.descriptors, fish)
        shifts = iter([0, 80, 140, 0])
        with patch.object(pond, "extract", side_effect=mark):
            self.assertTrue(r.begin("record"))
        r.input.key_down.assert_not_called()
        with self.assertRaises(pond.NavigationError):
            pond.load(self.path, "test", True)
        walk = rig(self.path)
        with patch.object(walk, "approach", return_value=object()) as approach:
            walk.begin("walk")
            self.assertEqual(approach.call_count, 6)
            self.assertIs(approach.call_args_list[0].args[0], approach.call_args_list[-1].args[0])
        fish = rig(self.path)
        with patch.object(fish, "approach", return_value=object()):
            fish.begin("fish")
            self.assertIsNotNone(fish.next_station())
            self.assertIsNotNone(fish.next_station())
            self.assertIsNone(fish.next_station())
            self.assertTrue(fish.finished)
            self.assertEqual(fish.station, 2)
        self.path.write_bytes(self.path.read_bytes()+b" ")
        with self.assertRaises(pond.NavigationError):
            pond.load(self.path, "test", True)

    def test_focus_hud_and_wrong_start_never_move(self):
        r = self.ring
        with patch.object(pond, "extract"), patch.object(pond, "locate", return_value=pond.Offset(80, 0, 0)):
            with self.assertRaises(pond.NavigationError):
                r.approach(None, start=True)
            r.idle.return_value = False
            with self.assertRaises(pond.NavigationError):
                r.approach(None)
            r.input.generation += 1
            with self.assertRaises(pond.NavigationError):
                r.check()
        r.input.key_down.assert_not_called()

    def test_failed_rewalk_revokes_previous_success(self):
        marks = [features(), features(1, True), features(2, True)]
        pond.write_json(self.path, {"version": 1, "profile": "test", "marks": [m.encode() for m in marks]})
        _, digest = pond.load(self.path, "test", False)
        pond.write_json(self.path.with_suffix(".walk.json"), digest)
        with patch.object(self.ring, "approach", side_effect=pond.NavigationError("lost")):
            with self.assertRaises(pond.NavigationError):
                self.ring.begin("walk")
        with self.assertRaisesRegex(pond.NavigationError, "试走"):
            pond.load(self.path, "test", True)

    def test_movement_stalls_and_releases(self):
        r = self.ring
        with patch.object(pond, "extract"), patch.object(pond, "locate", return_value=pond.Offset(0, -100, 0)):
            with self.assertRaisesRegex(pond.NavigationError, "进展"):
                r.approach(None)
        r.input.key_down.assert_called_with("forward")
        self.assertEqual(r.input.release.call_count, 4)

    def test_closed_loop_turn_then_step(self):
        r = self.ring
        offsets = [pond.Offset(0, 0, -15), pond.Offset(-90, 0, 0), pond.Offset(0, 0, 0), pond.Offset(0, 0, 0)]
        with patch.object(pond, "extract"), patch.object(pond, "locate", side_effect=offsets), patch.object(pond, "relative_camera") as turn:
            r.approach(None)
        turn.assert_called_once_with(r.rt.controller, -75, 0)
        r.input.key_down.assert_called_once_with("left")
        r.input.release.assert_called_once()

    def test_eight_stop_walk_with_simulated_camera_feedback(self):
        r = self.ring
        ref = features()
        positions = [(0, 0), (0, -80), (0, -160), (80, -160), (160, -160),
                     (160, -80), (160, 0), (80, 0), (40, 0)]
        def view(pos, fish=False):
            return pond.Mark(ref.xy - np.float32(pos), ref.descriptors, fish)
        # Keep projected landmarks within the normalized frame.
        ref.xy[:, 1] -= 50
        marks = [view(pos, i != 0).encode() for i, pos in enumerate(positions)]
        pond.write_json(self.path, {"version": 1, "profile": "test", "marks": marks})
        pos = np.zeros(2)
        direction = {"left": (-1, 0), "right": (1, 0), "forward": (0, -1), "backward": (0, 1)}
        def step(seconds, restore):
            self.assertFalse(restore)
            pos[:] += np.array(direction[r.input.key_down.call_args.args[0]]) * seconds * 800
        r.input.wait.side_effect = step
        with patch.object(pond, "extract", side_effect=lambda frame: view(pos)):
            r.begin("walk")
        self.assertEqual(r.station, 8)
        self.assertLessEqual(np.linalg.norm(pos), 24)
        self.assertTrue(r.finished)

    def test_stable_fish_only(self):
        fish = NS(cx=630, cy=260)
        detector = Mock(side_effect=[[fish], [], [fish]])
        self.assertIsNone(self.ring.find_target(None, detector))
        self.assertIs(self.ring.find_target(None, lambda f: [fish]), fish)

    def test_bad_profile_corrupt_and_missing(self):
        for content in (None, b"{", b'{"version":1,"profile":"bad"}', b'{"version":1,"profile":"test","marks":[1,2,3]}'):
            if content:
                self.path.write_bytes(content)
            with self.assertRaises(pond.NavigationError):
                pond.load(self.path, "test", False)


class PondIntegration(unittest.TestCase):
    def test_task_and_modes(self):
        cfg = json.loads((ROOT/"tasks/Fishing.json").read_text(encoding="utf8"))
        task = next(t for t in cfg["task"] if t["name"] == "fishing_pond_ring")
        entry = task["entry"]
        node = json.loads((ROOT/"resource/pipeline/common.json").read_text(encoding="utf8"))[entry]
        self.assertEqual(node["custom_action"], "maapetit.fishing")
        opt = cfg["option"][task["option"][0]]
        self.assertEqual(opt["default_case"], "record")
        self.assertEqual([c["pipeline_override"][entry]["custom_action_param"]["pond_mode"]
                          for c in opt["cases"]], ["record", "walk", "fish"])

    def test_action_skips_empty_then_cancels_then_catches_one_session(self):
        rt = Mock(stopped=False, capture_vertical_scale=1)
        rt.find_text.return_value = None
        vision = Mock(tool_tab_ready=False, rod_action_ready=False)
        vision.detect_bite.return_value = NS(scale=1., cc_score=.9, sq_score=.1)
        ring = Mock(marks=[1, 2, 3, 4], finished=True)
        ring.next_station.side_effect = [object(), object(), object(), None]
        fish = NS(cx=600, cy=240)
        ring.find_target.side_effect = [None, fish, fish]
        guard = Mock()
        guard.check_and_recover.return_value = NS(fatal=False, status="ok", recovered=False)
        with (
            patch.object(fishing, "Runtime", return_value=rt),
            patch.object(fishing, "FishingVision", return_value=vision),
            patch.object(fishing, "CoastalVision", return_value=Mock(reticle_ready=True)),
            patch.object(fishing, "FoodVision", return_value=Mock(ready=False)),
            patch.object(fishing, "DialogueDetector") as dialogue,
            patch.object(fishing, "NetworkReconnectGuard") as network,
            patch.object(fishing, "CoastalSampleCollector"),
            patch.object(fishing, "has_fishing_blocking_popup_cue", return_value=False),
            patch.object(fishing, "FishingSessionTracker") as stats,
            patch.object(fishing, "try_bind_tracker_account"),
            patch.object(fishing, "aim_and_cast_reticle", side_effect=[
                AimResult("cancelled", None), AimResult("hit_cast", None)]) as aim,
            patch.object(fishing, "run_reel_loop", return_value=ReelResult("caught", 0, False)),
            patch.object(fishing, "submit_aim_samples"),
            patch.object(pond, "PondRing", return_value=ring),
            patch("telemetry.record_task_metrics"),
        ):
            network.from_context.return_value = guard
            dialogue.return_value.detect.return_value = None
            argv = NS(node_name="MaaPetit_PondRingFishing", custom_action_param={"pond_mode":"fish", "record_harvest":False})
            self.assertTrue(fishing.FishingAction.run.__wrapped__(fishing.FishingAction(), None, argv))
            self.assertEqual(aim.call_count, 2)
            self.assertEqual(aim.call_args.kwargs["mode"], "strict")
            self.assertIs(aim.call_args.kwargs["initial_target"], fish)
            stats.assert_called_once()
            self.assertEqual(stats.return_value.finish.call_args.kwargs["casts"], 1)
            self.assertEqual(stats.return_value.finish.call_args.kwargs["catches"], 1)
