"""Pond perception for the existing coastal contour follower (1280 x 720)."""
import cv2
import numpy as np


def pond_water(frame):
    hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
    water = cv2.inRange(hsv, (84, 55, 23), (108, 255, 255))
    water[:155, :205] = 0
    water[:105, 965:] = 0
    water[535:, 1030:] = 0
    water = cv2.morphologyEx(water, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    water = cv2.morphologyEx(water, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(water)
    # Distant grass turns cyan and shaded treetops overlap the water hue.
    # Require a saturated blue-green core across each component, but keep
    # its dim shoreline and reflections for contour tracking.
    core = cv2.inRange(hsv, (89, 175, 23), (100, 255, 255))
    area = stats[:, cv2.CC_STAT_AREA]
    votes = np.bincount(labels[core != 0], minlength=len(area))
    keep = (area >= 6500) & (votes >= area * .40)
    keep[0] = False
    wet = keep[labels].astype(np.uint8) * 255
    # Very dark fish interiors can fall below V=23. Restore only small,
    # enclosed holes surrounded by confirmed water, never the bank/grass.
    contours, hierarchy = cv2.findContours(wet, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if hierarchy is not None:
        for contour, info in zip(contours, hierarchy[0]):
            if info[3] < 0:
                continue
            x, y, w, h = cv2.boundingRect(contour)
            if w <= 110 and h <= 85 and cv2.contourArea(contour) <= 4200:
                patch = hsv[y:y+h, x:x+w]
                if np.mean(patch[:, :, 2] < 35) > .20 and not np.any(
                    cv2.inRange(patch, (19, 55, 35), (80, 255, 255))
                ):
                    cv2.drawContours(wet, [contour], -1, 255, cv2.FILLED)
    return wet


def pond_lane(frame, water):
    # Require grass around the feet. Bridge narrow dividers and avatar occlusion
    # only for steering, never for the fishing detector.
    patch = cv2.cvtColor(frame[440:555, 445:835], cv2.COLOR_BGR2HSV)
    grass = cv2.inRange(patch, (19, 55, 45), (65, 255, 255))
    if np.count_nonzero(grass) < .24 * grass.size:
        return np.zeros_like(water)
    small = cv2.resize(water, (320, 180), interpolation=cv2.INTER_NEAREST)
    joined = cv2.morphologyEx(small, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    # A wider grass spur between successive pools can look like a turn.
    # Connect only overlapping water columns on our left, bounded by water
    # ahead AND behind. Never bridge the player's forward safety corridor.
    left = small[:, :150]
    bridge = cv2.morphologyEx(left, cv2.MORPH_CLOSE, np.ones((55, 1), np.uint8),
                              borderType=cv2.BORDER_REPLICATE)
    joined[:, :150] |= bridge
    return cv2.resize(joined, (1280, 720), interpolation=cv2.INTER_NEAREST)


def pond_fish(frame, detector, tracker, max_y, water=None):
    if water is None:
        water = pond_water(frame)
    kwargs = dict(ocean_mask=water, tracker=tracker, max_y=max_y)
    def valid(f):
        return 0 <= f.cx < 1280 and 0 <= f.cy < 720 and water[int(f.cy), int(f.cx)]

    hits = [f for f in detector(frame, use_ai=True, **kwargs) if valid(f)]
    # A detection in a bright pool must not suppress CV in shaded water.
    # Keep the AI ranking and suppress duplicate centres from the second pass.
    has_ai = bool(hits)
    if has_ai:
        sample = frame[::8, ::8]
        if np.count_nonzero((water[::8, ::8] != 0) & (sample.max(axis=2) < 65)) < 160:
            return hits
    for f in detector(frame, use_ai=False, **kwargs):
        if not valid(f) or (has_ai and frame[int(f.cy), int(f.cx)].max() >= 65):
            continue
        if not any((f.cx-g.cx)**2 + (f.cy-g.cy)**2 <= 36**2 for g in hits):
            hits.append(f)
    return hits
