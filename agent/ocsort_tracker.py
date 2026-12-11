"""Vendored MIT OC-SORT Kalman tracker (ORU + OCM) from ``noahcao/OC_SORT``.

Upstream repository: https://github.com/noahcao/OC_SORT
Upstream files:
- ``trackers/ocsort_tracker/kalmanfilter.py`` (``KalmanFilterNew`` with ``freeze``/``unfreeze`` ORU)
- ``trackers/ocsort_tracker/ocsort.py`` (``KalmanBoxTracker``, ``k_previous_obs``, ``speed_direction``)
License: MIT License (Copyright (c) 2022 Jinkun Cao / OC-SORT authors;
KalmanFilter base adapted from FilterPy by Roger Labbe, MIT License)

Minimal dependency adaptation:
- Replaces ``filterpy.common.reshape_z`` with a 6-line pure-NumPy equivalent so the
  tracker runs with zero extra packages beyond NumPy.
- Adds ``OcSortFishTracker`` as a thin timestamp-aware wrapper converting OC-SORT's
  filtered bbox state and Δt-step OCM observations into real-time ``(cx, cy, vx, vy)``
  in pixels/second for closed-loop fishing reticle aiming.
"""
from __future__ import annotations

from copy import deepcopy
import math
import sys

import numpy as np
from numpy import dot, eye, isscalar, zeros


def reshape_z(z, dim_z: int, ndim: int) -> np.ndarray:
    """Pure-NumPy equivalent of ``filterpy.common.reshape_z``."""
    z = np.atleast_2d(np.asarray(z, dtype=np.float64))
    if z.shape[1] == dim_z:
        z = z.T
    if z.shape != (dim_z, 1):
        z = z.reshape((dim_z, 1))
    if ndim == 1:
        z = z[:, 0]
    elif ndim == 0:
        z = z[0, 0]
    return z


def k_previous_obs(observations: dict[int, np.ndarray], cur_age: int, k: int):
    if len(observations) == 0:
        return [-1, -1, -1, -1, -1]
    for i in range(k):
        dt = k - i
        if cur_age - dt in observations:
            return observations[cur_age - dt]
    max_age = max(observations.keys())
    return observations[max_age]


def convert_bbox_to_z(bbox) -> np.ndarray:
    """Convert ``[x1, y1, x2, y2]`` bbox to ``[cx, cy, area, aspect_ratio]`` column vector."""
    w = max(1.0, float(bbox[2] - bbox[0]))
    h = max(1.0, float(bbox[3] - bbox[1]))
    x = float(bbox[0]) + w / 2.0
    y = float(bbox[1]) + h / 2.0
    s = w * h
    r = w / float(h + 1e-6)
    return np.array([x, y, s, r], dtype=np.float64).reshape((4, 1))


def convert_x_to_bbox(x: np.ndarray, score=None) -> np.ndarray:
    """Convert ``[cx, cy, area, aspect_ratio]`` state vector back to ``[x1, y1, x2, y2]``."""
    s = max(1.0, float(x[2, 0] if x.ndim == 2 else x[2]))
    r = max(1e-3, float(x[3, 0] if x.ndim == 2 else x[3]))
    cx = float(x[0, 0] if x.ndim == 2 else x[0])
    cy = float(x[1, 0] if x.ndim == 2 else x[1])
    w = math.sqrt(s * r)
    h = s / max(w, 1e-6)
    if score is None:
        return np.array([cx - w / 2.0, cy - h / 2.0, cx + w / 2.0, cy + h / 2.0], dtype=np.float64).reshape((1, 4))
    return np.array(
        [cx - w / 2.0, cy - h / 2.0, cx + w / 2.0, cy + h / 2.0, float(score)],
        dtype=np.float64,
    ).reshape((1, 5))


def speed_direction(bbox1, bbox2) -> np.ndarray:
    cx1, cy1 = (bbox1[0] + bbox1[2]) / 2.0, (bbox1[1] + bbox1[3]) / 2.0
    cx2, cy2 = (bbox2[0] + bbox2[2]) / 2.0, (bbox2[1] + bbox2[3]) / 2.0
    speed = np.array([cy2 - cy1, cx2 - cx1], dtype=np.float64)
    norm = math.sqrt((cy2 - cy1) ** 2 + (cx2 - cx1) ** 2) + 1e-6
    return speed / norm


class KalmanFilterNew(object):
    """OC-SORT ``KalmanFilterNew`` with Observation-Centric Re-Update (``freeze`` / ``unfreeze``)."""

    def __init__(self, dim_x: int, dim_z: int, dim_u: int = 0):
        if dim_x < 1:
            raise ValueError("dim_x must be 1 or greater")
        if dim_z < 1:
            raise ValueError("dim_z must be 1 or greater")
        if dim_u < 0:
            raise ValueError("dim_u must be 0 or greater")

        self.dim_x = dim_x
        self.dim_z = dim_z
        self.dim_u = dim_u

        self.x = zeros((dim_x, 1))
        self.P = eye(dim_x)
        self.Q = eye(dim_x)
        self.B = None
        self.F = eye(dim_x)
        self.H = zeros((dim_z, dim_x))
        self.R = eye(dim_z)
        self._alpha_sq = 1.0
        self.M = np.zeros((dim_x, dim_z))
        self.z = np.array([[None] * self.dim_z]).T

        self.K = np.zeros((dim_x, dim_z))
        self.y = zeros((dim_z, 1))
        self.S = np.zeros((dim_z, dim_z))
        self.SI = np.zeros((dim_z, dim_z))

        self._I = np.eye(dim_x)

        self.x_prior = self.x.copy()
        self.P_prior = self.P.copy()
        self.x_post = self.x.copy()
        self.P_post = self.P.copy()

        self._log_likelihood = math.log(sys.float_info.min)
        self._likelihood = sys.float_info.min
        self._mahalanobis = None

        self.history_obs: list[np.ndarray | None] = []
        self.inv = np.linalg.inv

        self.attr_saved: dict | None = None
        self.observed = False

    def predict(self, u=None, B=None, F=None, Q=None) -> None:
        if B is None:
            B = self.B
        if F is None:
            F = self.F
        if Q is None:
            Q = self.Q
        elif isscalar(Q):
            Q = eye(self.dim_x) * Q

        if B is not None and u is not None:
            self.x = dot(F, self.x) + dot(B, u)
        else:
            self.x = dot(F, self.x)

        self.P = self._alpha_sq * dot(dot(F, self.P), F.T) + Q

        self.x_prior = self.x.copy()
        self.P_prior = self.P.copy()

    def freeze(self) -> None:
        """Save Kalman parameters before an unassociated/occluded gap (ORU)."""
        self.attr_saved = {
            "x": self.x.copy(),
            "P": self.P.copy(),
            "Q": self.Q.copy(),
            "R": self.R.copy(),
            "F": self.F,
            "H": self.H,
            "K": self.K.copy(),
            "y": self.y.copy(),
            "S": self.S.copy(),
            "SI": self.SI.copy(),
            "_I": self._I,
            "x_prior": self.x_prior.copy(),
            "P_prior": self.P_prior.copy(),
            "x_post": self.x_post.copy(),
            "P_post": self.P_post.copy(),
            "z": deepcopy(self.z),
            "_log_likelihood": self._log_likelihood,
            "_likelihood": self._likelihood,
            "_mahalanobis": self._mahalanobis,
            "history_obs": list(self.history_obs),
            "inv": self.inv,
            "observed": self.observed,
            "_alpha_sq": self._alpha_sq,
            "M": self.M,
            "B": self.B,
            "dim_x": self.dim_x,
            "dim_z": self.dim_z,
            "dim_u": self.dim_u,
        }

    def unfreeze(self) -> None:
        """Re-update Kalman parameters over an occlusion gap via virtual linear trajectory (ORU)."""
        if self.attr_saved is not None:
            new_history = self.history_obs
            saved = self.attr_saved
            for key, val in saved.items():
                setattr(self, key, val)
            self.attr_saved = None
            self.history_obs = self.history_obs[:-1]
            occur = [int(d is None) for d in new_history]
            indices = np.where(np.array(occur) == 0)[0]
            if len(indices) < 2:
                return
            index1 = int(indices[-2])
            index2 = int(indices[-1])
            box1 = np.asarray(new_history[index1], dtype=np.float64).flatten()
            x1, y1, s1, r1 = float(box1[0]), float(box1[1]), max(1.0, float(box1[2])), max(1e-3, float(box1[3]))
            w1 = math.sqrt(s1 * r1)
            h1 = math.sqrt(s1 / r1)
            box2 = np.asarray(new_history[index2], dtype=np.float64).flatten()
            x2, y2, s2, r2 = float(box2[0]), float(box2[1]), max(1.0, float(box2[2])), max(1e-3, float(box2[3]))
            w2 = math.sqrt(s2 * r2)
            h2 = math.sqrt(s2 / r2)
            time_gap = max(1, index2 - index1)
            dx = (x2 - x1) / time_gap
            dy = (y2 - y1) / time_gap
            dw = (w2 - w1) / time_gap
            dh = (h2 - h1) / time_gap
            for i in range(time_gap):
                x = x1 + (i + 1) * dx
                y = y1 + (i + 1) * dy
                w = max(1.0, w1 + (i + 1) * dw)
                h = max(1.0, h1 + (i + 1) * dh)
                s = w * h
                r = w / float(h)
                new_box = np.array([x, y, s, r], dtype=np.float64).reshape((4, 1))
                self.update(new_box)
                if i != (time_gap - 1):
                    self.predict()

    def update(self, z, R=None, H=None) -> None:
        self._log_likelihood = None
        self._likelihood = None
        self._mahalanobis = None

        self.history_obs.append(z)

        if z is None:
            if self.observed:
                self.freeze()
            self.observed = False
            self.z = np.array([[None] * self.dim_z]).T
            self.x_post = self.x.copy()
            self.P_post = self.P.copy()
            self.y = zeros((self.dim_z, 1))
            return

        if not self.observed:
            self.unfreeze()
        self.observed = True

        if R is None:
            R = self.R
        elif isscalar(R):
            R = eye(self.dim_z) * R

        if H is None:
            z = reshape_z(z, self.dim_z, self.x.ndim)
            H = self.H

        self.y = z - dot(H, self.x)
        PHT = dot(self.P, H.T)
        self.S = dot(H, PHT) + R
        self.SI = self.inv(self.S)
        self.K = dot(PHT, self.SI)
        self.x = self.x + dot(self.K, self.y)

        I_KH = self._I - dot(self.K, H)
        self.P = dot(dot(I_KH, self.P), I_KH.T) + dot(dot(self.K, R), self.K.T)

        self.z = z.copy()
        self.x_post = self.x.copy()
        self.P_post = self.P.copy()


class KalmanBoxTracker(object):
    """OC-SORT ``KalmanBoxTracker`` (7-state constant-velocity KF + ORU + OCM)."""

    count = 0

    _F = np.array(
        [
            [1, 0, 0, 0, 1, 0, 0],
            [0, 1, 0, 0, 0, 1, 0],
            [0, 0, 1, 0, 0, 0, 1],
            [0, 0, 0, 1, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0, 1, 0],
            [0, 0, 0, 0, 0, 0, 1],
        ],
        dtype=np.float64,
    )
    _H = np.array(
        [
            [1, 0, 0, 0, 0, 0, 0],
            [0, 1, 0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 0],
        ],
        dtype=np.float64,
    )

    def __init__(self, bbox, delta_t: int = 3):
        self.kf = KalmanFilterNew(dim_x=7, dim_z=4)
        self.kf.F = KalmanBoxTracker._F
        self.kf.H = KalmanBoxTracker._H

        self.kf.R[2:, 2:] *= 10.0
        self.kf.P[4:, 4:] *= 1000.0
        self.kf.P *= 10.0
        self.kf.Q[-1, -1] *= 0.01
        self.kf.Q[4:, 4:] *= 0.01

        self.kf.x[:4] = convert_bbox_to_z(bbox)
        self.time_since_update = 0
        self.id = KalmanBoxTracker.count
        KalmanBoxTracker.count += 1
        self.history: list[np.ndarray] = []
        self.hits = 0
        self.hit_streak = 0
        self.age = 0

        self.last_observation = np.array([-1, -1, -1, -1, -1], dtype=np.float64)
        self.observations: dict[int, np.ndarray] = {}
        self.history_observations: list[np.ndarray] = []
        self.velocity: np.ndarray | None = None
        self.delta_t = int(delta_t)

    def update(self, bbox) -> None:
        if bbox is not None:
            bbox_arr = np.asarray(bbox, dtype=np.float64)
            if self.last_observation.sum() >= 0:
                previous_box = None
                for i in range(self.delta_t):
                    dt = self.delta_t - i
                    if self.age - dt in self.observations:
                        previous_box = self.observations[self.age - dt]
                        break
                if previous_box is None:
                    previous_box = self.last_observation
                self.velocity = speed_direction(previous_box, bbox_arr)

            self.last_observation = bbox_arr
            self.observations[self.age] = bbox_arr
            self.history_observations.append(bbox_arr)

            self.time_since_update = 0
            self.history = []
            self.hits += 1
            self.hit_streak += 1
            self.kf.update(convert_bbox_to_z(bbox_arr))
        else:
            self.kf.update(None)

    def predict(self) -> np.ndarray:
        if (self.kf.x[6] + self.kf.x[2]) <= 0:
            self.kf.x[6] *= 0.0
        self.kf.predict()
        self.age += 1
        if self.time_since_update > 0:
            self.hit_streak = 0
        self.time_since_update += 1
        self.history.append(convert_x_to_bbox(self.kf.x))
        return self.history[-1]

    def get_state(self) -> np.ndarray:
        return convert_x_to_bbox(self.kf.x)


class OcSortFishTracker:
    """Single-target timestamp-aware wrapper around ``KalmanBoxTracker`` for fish aiming.

    - Converts ``(x, y, w, h)`` detections into OC-SORT ``[x1, y1, x2, y2]`` bboxes.
    - Runs ``predict()`` on every frame and ``update(None)`` during reticle/ripple
      occlusion gaps so OC-SORT ORU (``freeze`` / ``unfreeze``) preserves velocity without
      covariance divergence.
    - Reports filtered ``(cx, cy)`` and real-time ``(vx, vy)`` in ``px/s`` combining
      OC-SORT's Kalman velocity with the ``delta_t``-step OCM chord velocity.
    """

    def __init__(self, *, delta_t: int = 3, max_speed_px_s: float = 220.0) -> None:
        self._delta_t = max(1, int(delta_t))
        self._max_speed_px_s = float(max_speed_px_s)
        self._tracker: KalmanBoxTracker | None = None
        self._obs_times: dict[int, float] = {}
        self._frame_dts: list[float] = []
        self._last_step_t: float | None = None
        self._last_obs_t: float | None = None
        self._vel_samples = 0

    @property
    def active(self) -> bool:
        return self._tracker is not None

    @property
    def vel_samples(self) -> int:
        return self._vel_samples

    @property
    def missed_steps(self) -> int:
        return self._tracker.time_since_update if self._tracker is not None else 0

    def reset(self) -> None:
        self._tracker = None
        self._obs_times.clear()
        self._frame_dts.clear()
        self._last_step_t = None
        self._last_obs_t = None
        self._vel_samples = 0

    @staticmethod
    def _xywh_to_xyxy(
        cx: float, cy: float, box: tuple[int, int, int, int] | None
    ) -> np.ndarray:
        if box is not None and len(box) >= 4 and box[2] > 2 and box[3] > 2:
            x, y, w, h = float(box[0]), float(box[1]), float(box[2]), float(box[3])
            return np.array([x, y, x + w, y + h, 1.0], dtype=np.float64)
        half = 32.0
        return np.array([cx - half, cy - half, cx + half, cy + half, 1.0], dtype=np.float64)

    def init(
        self,
        cx: float,
        cy: float,
        box: tuple[int, int, int, int] | None,
        timestamp_s: float,
    ) -> None:
        xyxy = self._xywh_to_xyxy(cx, cy, box)
        self._tracker = KalmanBoxTracker(xyxy, delta_t=self._delta_t)
        # Seed initial observation history so ORU freeze/unfreeze has an anchor from step 0.
        self._tracker.update(xyxy)
        self._obs_times = {self._tracker.age: float(timestamp_s)}
        self._frame_dts = []
        self._last_step_t = float(timestamp_s)
        self._last_obs_t = float(timestamp_s)
        self._vel_samples = 0

    def step(
        self,
        timestamp_s: float,
        detection: tuple[float, float, tuple[int, int, int, int] | None] | None,
    ) -> tuple[float, float, float, float]:
        """Advance one frame and return ``(cx, cy, vx_px_s, vy_px_s)``."""
        now_t = float(timestamp_s)
        if self._tracker is None:
            if detection is None:
                return (0.0, 0.0, 0.0, 0.0)
            self.init(detection[0], detection[1], detection[2], now_t)
            return (float(detection[0]), float(detection[1]), 0.0, 0.0)

        if self._last_step_t is not None:
            dt_step = now_t - self._last_step_t
            if 0.02 <= dt_step <= 1.0:
                self._frame_dts.append(dt_step)
                if len(self._frame_dts) > 12:
                    self._frame_dts.pop(0)
        self._last_step_t = now_t

        self._tracker.predict()

        if detection is not None:
            xyxy = self._xywh_to_xyxy(detection[0], detection[1], detection[2])
            self._tracker.update(xyxy)
            self._obs_times[self._tracker.age] = now_t
            self._last_obs_t = now_t
            if self._tracker.hits >= 2:
                self._vel_samples += 1
        else:
            self._tracker.update(None)

        cx = float(self._tracker.kf.x[0, 0])
        cy = float(self._tracker.kf.x[1, 0])
        vx, vy = self.velocity_px_s(now_t)
        return (cx, cy, vx, vy)

    def velocity_px_s(self, now_t: float | None = None) -> tuple[float, float]:
        """Return bounded ``(vx, vy)`` in pixels/second combining KF velocity and OCM chord."""
        if self._tracker is None or self._vel_samples < 1:
            return (0.0, 0.0)

        # Median frame period converts per-frame KF velocity to px/s without single-frame spikes.
        med_dt = float(np.median(self._frame_dts)) if self._frame_dts else 0.16
        med_dt = max(0.04, min(0.50, med_dt))
        kf_vx = float(self._tracker.kf.x[4, 0]) / med_dt
        kf_vy = float(self._tracker.kf.x[5, 0]) / med_dt

        # OC-SORT OCM: Δt-step observation chord suppresses single-frame YOLO bbox jitter.
        cur_age = self._tracker.age
        ocm_vx, ocm_vy = kf_vx, kf_vy
        if cur_age in self._tracker.observations and cur_age in self._obs_times:
            cur_box = self._tracker.observations[cur_age]
            cur_t = self._obs_times[cur_age]
            prev_age = None
            for i in range(self._delta_t):
                cand = cur_age - (self._delta_t - i)
                if cand in self._tracker.observations and cand in self._obs_times:
                    prev_age = cand
                    break
            if prev_age is not None:
                dt_ocm = cur_t - self._obs_times[prev_age]
                if 0.06 <= dt_ocm <= 1.2:
                    pb = self._tracker.observations[prev_age]
                    cx1, cy1 = (pb[0] + pb[2]) * 0.5, (pb[1] + pb[3]) * 0.5
                    cx2, cy2 = (cur_box[0] + cur_box[2]) * 0.5, (cur_box[1] + cur_box[3]) * 0.5
                    ocm_vx = (cx2 - cx1) / dt_ocm
                    ocm_vy = (cy2 - cy1) / dt_ocm

        vx = 0.55 * kf_vx + 0.45 * ocm_vx
        vy = 0.55 * kf_vy + 0.45 * ocm_vy

        # Gently decay velocity during long occlusion gaps so reticle never runs off into empty water.
        if now_t is not None and self._last_obs_t is not None:
            gap = max(0.0, float(now_t) - self._last_obs_t)
            if gap > 0.60:
                decay = max(0.0, math.exp(-(gap - 0.60) * 2.5))
                vx *= decay
                vy *= decay

        speed = math.hypot(vx, vy)
        if speed > self._max_speed_px_s:
            scale = self._max_speed_px_s / speed
            vx *= scale
            vy *= scale
        return (vx, vy)
