"""B02 — integrazione per parti ciclica, Manim CE 0.22.1. Every formula comes from steps.py (SymPy, checked by oracle.py);
the scene logs which formulas it shows in each beat (B02_LOG) so a check can confirm nothing unverified reaches the screen.
Beat timing comes from the real narration durations (studio/build/b02/speech/*.json).

  B02_SPEECH=build/b02/speech B02_LOG=build/b02/shown.json manim render -r 1920,1080 --fps 30 slices/b02/scene.py B02
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manim import *
import sympy as sp
import steps as S

BG, INK, DIM, TEAL, AMBER, RED = '#04060b', '#eef2f9', '#8e9bb5', '#3fe0bb', '#ffad45', '#ff6b7d'
LANG = os.environ.get('B02_LANG', 'it')  # 'en': English narration and on-screen words (formulas are shared)
NARR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'narration_en.json' if LANG == 'en' else 'narration.json')))
TX = {'name': 'Cyclic integration by parts', 'ok': 'verified with SymPy', 'when': 'it works when the factors reproduce themselves:', 'try': 'YOUR TURN', 'close': 'When an integral comes back, do not start over: solve for it.'} if LANG == 'en' else \
     {'name': 'Integrazione per parti ciclica', 'ok': 'verificato con SymPy', 'when': 'funziona quando i fattori si riproducono:', 'try': 'PROVA TU', 'close': 'Quando un integrale ritorna, non ripartire da capo: risolvi per lui.'}
# B02_FORMAT=vertical (render with -r 1080,1920): 9:16 frame 8 units wide, so formula sizes stay close to the 16:9 cut;
# anything wider than the frame is scaled to fit, side notes go above the derivation instead of to its right
VERT = os.environ.get('B02_FORMAT') == 'vertical'
if VERT: config.frame_width, config.frame_height = 8.0, 8.0 * 16 / 9
def fit(m, w=0.9):
    if VERT and m.width > w * config.frame_width: m.scale_to_fit_width(w * config.frame_width)
    return m
def side(g): return g.move_to(UP * 3.9) if VERT else g.to_edge(RIGHT, buff=0.7).shift(UP * 2.6)
SPEECH = os.environ['B02_SPEECH']; LEAD, TAIL = 0.45, 0.8; PAUSE = {'exercise': 5.0, 'hook': 1.2, 'cycle': 1.2, 'close': 2.0}
D = S.display()
def line(k): return D[k]
VERIFY, TRAP, TRANSFER_Q, TRANSFER_A = D['verify'], D['trap'], D['transfer_q'], D['transfer_a']

class B02(Scene):
    def M(self, s, size=46, color=INK):
        m = MathTex(s, font_size=size, color=color, substrings_to_isolate=['I', 'J'])
        m.set_color_by_tex('I', TEAL); m.set_color_by_tex('J', AMBER); self.shown.setdefault(self.beat, []).append(s); return fit(m)
    def T(self, s, size=26, color=DIM): return fit(Text(s, font='Avenir Next', font_size=size, color=color))
    def construct(self):
        self.camera.background_color = ManimColor(BG); self.shown = {}; self.beat = None
        dur = {n['beat']: json.load(open(os.path.join(SPEECH, n['id'] + '.json')))['duration'] for n in NARR}
        beats, t0 = [], 0.6
        for n in NARR: d = LEAD + dur[n['beat']] + TAIL + PAUSE.get(n['beat'], 0); beats.append({'beat': n['beat'], 'id': n['id'], 't0': round(t0, 3), 'say': round(t0 + LEAD, 3), 'dur': d}); t0 += d
        self.wait(0.6); starts = {}
        def begin(beat): self.beat = beat; starts[beat] = self.renderer.time  # actual scene time: the audio is placed from these
        def run(beat, *anims, rt=1.2):
            if beat not in starts: begin(beat)
            b = next(x for x in beats if x['beat'] == beat)
            if anims: self.play(*anims, run_time=rt)
            self.wait(max(0.05, starts[beat] + b['dur'] - self.renderer.time))
        title = self.T('NEUROCINEMA · B02', 18).to_corner(UL, buff=0.5); name = self.T(TX['name'], 30, INK).next_to(title, DOWN, aligned_edge=LEFT, buff=0.12)
        self.add(title, name)
        # hook: the equation where the integral comes back, then cleared
        begin('hook'); hook = self.M(line('substitute'), 54)
        run('hook', FadeIn(hook, shift=UP * 0.2))
        self.play(FadeOut(hook), run_time=0.5)
        # setup
        begin('setup'); L1 = self.M(line('def_I'), 52).move_to(UP * 1.6); run('setup', Write(L1))
        # first integration by parts, with the choice shown
        begin('parts1'); ch1 = VGroup(self.M(D['parts_1_choice'], 34, DIM), self.M(D['parts_1_dv'], 34, DIM)).arrange(DOWN, aligned_edge=LEFT); side(ch1)
        L2 = self.M(line('parts_1'), 52).move_to(UP * 1.6); run('parts1', FadeIn(ch1), TransformMatchingTex(L1, L2))
        begin('nameJ'); L3 = self.M(line('name_J'), 52).move_to(UP * 1.6); Jdef = self.M(D['J_def'], 38).next_to(L3, DOWN, buff=0.5)
        run('nameJ', TransformMatchingTex(L2, L3), FadeIn(Jdef, shift=DOWN * 0.2), FadeOut(ch1))
        begin('parts2'); ch2 = VGroup(self.M(D['parts_2_choice'], 34, DIM), self.M(D['parts_2_dv'], 34, DIM)).arrange(DOWN, aligned_edge=LEFT); side(ch2)
        L4 = self.M(line('parts_2'), 52).move_to(DOWN * 0.2); run('parts2', FadeIn(ch2), TransformMatchingTex(Jdef, L4))
        begin('cycle'); L5 = self.M(line('cycle'), 52).move_to(DOWN * 0.2)
        run('cycle', TransformMatchingTex(L4, L5), FadeOut(ch2))
        self.play(Indicate(L5.get_part_by_tex('I'), color=TEAL, scale_factor=1.6), run_time=0.8)
        begin('collect'); L6 = self.M(line('substitute'), 52).move_to(UP * 0.7); L7 = self.M(line('collect'), 52).move_to(DOWN * 0.9)
        self.play(FadeOut(L5), TransformMatchingTex(L3, L6), run_time=1.0)
        run('collect', FadeIn(L7, shift=DOWN * 0.2), rt=1.0)
        begin('solve'); L8 = self.M(line('solve'), 56).move_to(UP * 0.4); box = SurroundingRectangle(L8, color=TEAL, buff=0.25, corner_radius=0.12)
        V = self.M(VERIFY, 40, DIM).move_to(DOWN * 1.4); ok = self.T(TX['ok'], 22, TEAL).next_to(V, DOWN, buff=0.25)
        run('solve', FadeOut(L6), TransformMatchingTex(L7, L8), Create(box), FadeIn(V), FadeIn(ok), rt=1.6)
        # the trap: switching the choice gives an identity
        begin('trap'); keep = VGroup(L8, box); self.play(keep.animate.scale(0.6).to_edge(UP, buff=1.4), FadeOut(V), FadeOut(ok), run_time=0.8)
        tr1 = self.M(D['trap_choice'], 34, DIM).move_to(UP * 0.4); tr2 = self.M(TRAP, 50).next_to(tr1, DOWN, buff=0.45)
        tr3 = self.M(D['trap_back'], 46).next_to(tr2, DOWN, buff=0.45); cross = Cross(tr3, stroke_color=RED, stroke_width=5)
        run('trap', FadeIn(tr1), FadeIn(tr2), FadeIn(tr3, shift=DOWN * 0.2), Create(cross), rt=1.8)
        begin('when'); when = VGroup(self.T(TX['when'], 28, INK), self.M(D['when'], 44)).arrange(DOWN, buff=0.35).move_to(DOWN * 0.4)
        run('when', FadeOut(VGroup(tr1, tr2, tr3, cross)), FadeIn(when, shift=UP * 0.2))
        begin('exercise'); q = self.M(TRANSFER_Q, 54).move_to(DOWN * 0.2); tag = self.T(TX['try'], 20, AMBER).next_to(q, UP, buff=0.5)
        run('exercise', FadeOut(when), FadeOut(keep), FadeIn(tag), Write(q))
        begin('answer'); a = self.M(TRANSFER_A, 48).move_to(DOWN * 0.2); run('answer', TransformMatchingTex(q, a), FadeOut(tag))
        begin('close'); c = (VGroup(*[self.T(x, 32, INK) for x in TX['close'].replace(': ', ':|').split('|')]).arrange(DOWN, buff=0.22) if VERT else self.T(TX['close'], 32, INK)).move_to(DOWN * 0.2)
        run('close', FadeOut(a), FadeIn(c))
        self.play(FadeOut(c), FadeOut(title), FadeOut(name), run_time=0.8)
        for b in beats: b['t0'] = round(starts[b['beat']], 4); b['say'] = round(starts[b['beat']] + LEAD, 4)
        json.dump({'lang': LANG, 'format': 'vertical' if VERT else 'landscape', 'beats': beats, 'shown': self.shown, 'duration': round(self.renderer.time, 4), 'fps': config.frame_rate}, open(os.environ['B02_LOG'], 'w'), ensure_ascii=False, indent=1)
