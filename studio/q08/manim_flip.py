"""Q08 renderer comparison, Manim CE 0.22.1: the B01 flip shot driven by the shared timeline (same t per frame as three.js).

Geometry is recomputed from A(t) every frame; formulas are real LaTeX (MathTex). Writes a per-frame log in the common
format read by q08/oracle_q08.py. Manim is 2D: the orientation colour is a choice in code (sign of det), not a back face.

  Q08_TIMELINE=build/q08/timeline.json Q08_LOG=build/q08/manim/log.json \
  manim render -r 1920,1080 --fps 30 --media_dir build/q08/manim/media -o flip.mp4 q08/manim_flip.py Flip
"""
import json, math, os
import numpy as np
from manim import *

TL = json.load(open(os.environ['Q08_TIMELINE']))
FRONT, BACK = ManimColor('#16a385'), ManimColor('#d97b25')
ORIGIN_SCENE, U = np.array([-3.6, -2.3, 0.0]), 1.55  # plane origin in scene units, scene units per plane unit
SQUARE = [(0, 0), (1, 0), (1, 1), (0, 1)]
ARC = [(0.5 + 0.26 * math.cos(math.pi * (0.25 + 1.45 * i / 40)), 0.5 + 0.26 * math.sin(math.pi * (0.25 + 1.45 * i / 40))) for i in range(41)]

def A(t): return np.array([[1 - 2 * t, 0.0], [0.0, 1 + t]])
def P(xy): return ORIGIN_SCENE + U * np.array([xy[0], xy[1], 0.0])

class Flip(Scene):
    def construct(self):
        self.camera.background_color = ManimColor('#04060b')
        fw, fh, W, H = config.frame_width, config.frame_height, config.pixel_width, config.pixel_height
        to_px = lambda p: [round((p[0] + fw / 2) / fw * W, 2), round((fh / 2 - p[1]) / fh * H, 2)]
        ref = VGroup(*[Line(P((k, -3)), P((k, 4)), stroke_width=1, color='#1b2436') for k in range(-3, 5)],
                     *[Line(P((-3, k)), P((4, k)), stroke_width=1, color='#1b2436') for k in range(-3, 5)])
        self.add(ref)
        formula = MathTex(r'\det A(t) = (1-2t)(1+t)', font_size=34, color='#a3aec4').to_corner(UR, buff=0.6)
        self.add(formula); dyn = VGroup()
        frames = []
        for f in TL['frames']:
            t = f['t']; M = A(t); d = float(np.linalg.det(M)); V = [M @ np.array(v, float) for v in SQUARE]
            new_grid = VGroup(*[Line(P(M @ np.array(a)), P(M @ np.array(b)), stroke_width=1.6, color='#3f74b8', stroke_opacity=0.55)
                                for k in range(-3, 5) for a, b in (((k, -3), (k, 4)), ((-3, k), (4, k)))])
            mgrid = new_grid
            col = FRONT if d > 1e-9 else BACK if d < -1e-9 else WHITE
            square = (Polygon(*[P(v) for v in V], color=WHITE, stroke_width=3, fill_color=col, fill_opacity=0.92 if abs(d) > 1e-9 else 0))
            c1, c2 = M[:, 0], M[:, 1]
            e1 = (Arrow(P((0, 0)), P(c1), buff=0, color='#ff5e7e', stroke_width=7, max_tip_length_to_length_ratio=0.25) if np.linalg.norm(c1) > 1e-3 else VMobject())
            e2 = (Arrow(P((0, 0)), P(c2), buff=0, color='#69a0ff', stroke_width=7, max_tip_length_to_length_ratio=0.25))
            pts = [P(M @ np.array(p)) for p in ARC]
            if abs(d) > 1e-9:  # polyline plus a triangular head along the last segment (same construction as the three.js marker)
                tip, prv = pts[-1], pts[-4]; u = (tip - prv) / (np.linalg.norm(tip - prv) or 1); nrm = np.array([-u[1], u[0], 0]); h = 0.17
                arc = (VGroup(VMobject(stroke_color=WHITE, stroke_width=4).set_points_as_corners(pts),
                                  Polygon(tip + u * h * 0.6, tip + nrm * h * 0.5, tip - nrm * h * 0.5, color=WHITE, fill_color=WHITE, fill_opacity=1, stroke_width=0)))
            else: arc = VMobject()
            mat = DecimalMatrix([[M[0, 0], M[0, 1]], [M[1, 0], M[1, 1]]], element_to_mobject_config={'num_decimal_places': 2}, h_buff=1.6).scale(0.8)
            dl = 0.0 if abs(d) < 0.005 else round(d, 2)
            detm = MathTex(r'\det =', font_size=48, color='#eef2f9'); val = DecimalNumber(dl, num_decimal_places=2, font_size=64, color='#3fe0bb' if dl > 0 else '#ffad45' if dl < 0 else WHITE)
            lab = MathTex(r'A(t) =', font_size=44); row = VGroup(lab, mat).arrange(RIGHT, buff=0.25)
            tl = MathTex(rf't = {t:.2f}'.replace('.', '{,}'), font_size=36, color='#a3aec4')
            panel = (VGroup(row, tl, VGroup(detm, val).arrange(RIGHT, buff=0.3)).arrange(DOWN, aligned_edge=LEFT, buff=0.45).to_edge(RIGHT, buff=0.7).shift(DOWN * 0.3))
            drawn = list(square.get_vertices()[:4]) if abs(d) > 1e-9 else [P(v) for v in V]
            plane = [[float((p[0] - ORIGIN_SCENE[0]) / U), float((p[1] - ORIGIN_SCENE[1]) / U)] for p in drawn]
            spx = [to_px(p) for p in drawn]
            a = sum(spx[i][0] * spx[(i + 1) % 4][1] - spx[(i + 1) % 4][0] * spx[i][1] for i in range(4))  # y down: CCW in the plane is negative here
            frames.append({'i': f['i'], 't': t, 'vertices': plane, 'det_label': dl, 'screen_px': spx, 'screen_winding': 0 if abs(a) < 1e-6 else (1 if a < 0 else -1)})
            self.remove(dyn); dyn = VGroup(mgrid, square, e1, e2, arc, panel); self.add(dyn)
            self.wait(1 / config.frame_rate)
        json.dump({'renderer': 'manim', 'version': '0.22.1', 'fps': config.frame_rate, 'width': W, 'height': H, 'front_face': '#16a385', 'back_face': '#d97b25',
                   'orientation_display': 'fill colour chosen from sign(det) in code (2D renderer, no back face)', 'frames': frames}, open(os.environ['Q08_LOG'], 'w'))
