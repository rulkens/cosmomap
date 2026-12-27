"""
sampleCurve.py: the smooth line through an annotated curve's points, as dense nodes. The same
arithmetic as src/utils/galaxy/structure/curves/nodes/{curveSegment,sampleCurve}.ts.
"""

import math


def nearest_angle(angle, near):
    return angle + 2 * math.pi * math.floor((near - angle) / (2 * math.pi) + 0.5)


def xy(node):
    return (node["radius"] * math.cos(node["angle"]), node["radius"] * math.sin(node["angle"]))


def mirrored(end, inner):
    return 2 * end - inner


def hermite(u, start, m1, end, m2):
    u2 = u * u
    u3 = u2 * u
    return (2 * u3 - 3 * u2 + 1) * start + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * end + (u3 - u2) * m2


def curve_segment(nodes, i):
    a, b = nodes[i], nodes[i + 1]
    before = nodes[i - 1] if i > 0 else None
    after = nodes[i + 2] if i + 2 < len(nodes) else None
    p1, p2 = xy(a), xy(b)
    p0 = xy(before) if before else (mirrored(p1[0], p2[0]), mirrored(p1[1], p2[1]))
    p3 = xy(after) if after else (mirrored(p2[0], p1[0]), mirrored(p2[1], p1[1]))

    def knot(p, q):
        return max(1e-6, math.sqrt(math.hypot(q[0] - p[0], q[1] - p[1])))

    d1, d2, d3 = knot(p0, p1), knot(p1, p2), knot(p2, p3)

    def tangents(k):
        return (
            d2 * ((p1[k] - p0[k]) / d1 - (p2[k] - p0[k]) / (d1 + d2) + (p2[k] - p1[k]) / d2),
            d2 * ((p2[k] - p1[k]) / d2 - (p3[k] - p1[k]) / (d2 + d3) + (p3[k] - p2[k]) / d3),
        )

    tx, ty = tangents(0), tangents(1)

    def at(u):
        def scalar(key):
            start, end = a[key], b[key]
            prior = before[key] if before else mirrored(start, end)
            following = after[key] if after else mirrored(end, start)
            return max(0, hermite(u, start, (end - prior) / 2, end, (following - start) / 2))

        x = hermite(u, p1[0], tx[0], p2[0], tx[1])
        y = hermite(u, p1[1], ty[0], p2[1], ty[1])
        node = {
            "angle": nearest_angle(math.atan2(y, x), a["angle"] + (b["angle"] - a["angle"]) * u),
            "radius": math.hypot(x, y),
            "width": scalar("width"),
            "contrast": scalar("contrast"),
        }
        if a.get("unsure"):
            node["unsure"] = True
        return node

    return at


def sample_curve(nodes, max_step=0.02):
    out = []
    for i in range(len(nodes) - 1):
        a, b = nodes[i], nodes[i + 1]
        turn = b["angle"] - a["angle"]
        arc = math.hypot(b["radius"] - a["radius"], turn * ((a["radius"] + b["radius"]) / 2))
        steps = max(1, math.ceil(max(arc, abs(turn) / 4) / max_step))
        at = curve_segment(nodes, i)
        out.append(a)
        out.extend(at(s / steps) for s in range(1, steps))
    return out + list(nodes[-1:])


def dense_curves(annotation):
    """An annotation's arms as dense curves, a spur's parent by position: a file holds only points."""
    arms = (annotation or {}).get("arms") or []
    places = {arm["id"]: i for i, arm in enumerate(arms)}
    return [
        {
            "kind": arm["kind"],
            "parent": places.get(arm["parent"]),
            "significance": arm["significance"],
            "nodes": sample_curve(arm["nodes"]),
        }
        for arm in arms
    ]
