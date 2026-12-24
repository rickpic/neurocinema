> **v1.6 — precedenza:** leggere `docs/08_DIGITAL_HUMAN_QUALITY.md` insieme ai documenti 05–07 e a `benchmarks/AVATAR_ACCEPTANCE.md` prima di ogni lavoro. Il digital human deve essere realmente 3D, dettagliato e fedele alla sola reference CGI inclusa. Nessun prototipo procedurale precedente. Un fallback 2D non supera la Fase 0. La posizione inline e preferita; in alto a sinistra dello stesso messaggio e un'alternativa se supportata.

# v1.4 — True 3D full-head companion: non-negotiable quality gate

The approved CGI reference `assets/gabriele_avatar_reference.png` remains the aesthetic target. The prior procedural GLB was rejected by Gabriele and removed entirely. Do not reuse, reconstruct, or imitate it. No original photo is included. Back and side geometry are inferred, not observed ground truth.

## Required first milestone
Before general discovery, reconstruct a stylized-realistic full-head digital human with the same facial identity, curls on temples and rear, clean-shaven face, separate eyebrows, warm brown skin, full lips, white open-collar shirt, gold hoops and diamond studs on both ears. No earbuds. Use true spatial geometry, not an image plane, a 2D warping effect, or a talking video presented as 3D. A 3D Gaussian representation may be acceptable if genuinely full-head, controllable and real-time; otherwise use a mesh with rig/shape keys. Generate coherent views at 0, +/-45, +/-90 and 180 degrees; orbit camera independently of neck movement. Establish the rear hairstyle as an inferred design consistent with the approved portrait. Preserve face identity, accessories and style under all angles and expressions. Reference quality is mandatory.

Required animation: anatomically plausible neck yaw/pitch/roll (small speaking motions, distinct nod and shake); bilateral and unilateral natural blink with actual eyelid closure; separate brow raise/furrow; eye gaze; jaw, lips, cheeks and appropriate visemes with mouth interior, teeth and tongue; semantic gestures and synchronized Italian speech. No cyclic random mouth opening claimed as lip-sync. Include idle and speaking, replay, mute and stop. Full 360 is camera orbit demonstration, NOT a physically impossible 360 neck rotation. Hair and accessories must move with head without clipping. Distinguish real Gabriele statements from AI-inspired contributions. Do not claim a final avatar until reference likeness and motion gate pass. No spending/uploading reference externally without approval.

## Research candidates, verified at documentation level 2026-12-23
- OMEGA-Avatar https://omega-avatar.github.io/OMEGA-Avatar/ ; https://arxiv.org/abs/2602.11693 — single-image full-head 360 animatable Gaussians; code listed coming soon. Do not block on unreleased model.
- FHAvatar https://github.com/ShaelynZ/fhavatar ; https://shaelynz.github.io/fhavatar/ — single-image full-head 360; verify actual code/checkpoint availability and license, no claim of installability from paper alone.
- LAM https://aigc3d.github.io/projects/LAM/ — single-image animatable Gaussian head, WebGL and audio-to-expression; inspect official linked repo and checkpoints, licensing, hardware, back view fidelity on stylized portraits. Evaluate OpenAvatarChat integration. Do not assume complete posterior coverage.
- FateAvatar https://github.com/zjwfufu/FateAvatar — full-head 360 reconstruction from monocular video, not single image; source video and CUDA prerequisites. Candidate only if available authorized inputs.
- UnumAvatar https://github.com/corpunum/UnumAvatar — MediaPipe/Blender/Three.js/Rhubarb mesh pipeline; simplified hair and front photo texture are not sufficient final quality.
- S-Avatar https://arxiv.org/abs/2607.28164 — diffusion-guided Gaussian avatars, evaluate actual release.
- TalkingHead https://github.com/met4citizen/TalkingHead — rigged mesh real-time animation candidate. Validate morph-target contract and Italian speech.
- Higgsfield https://higgsfield.ai/ai-talking-avatar — primarily video outputs, credit based, not a substitute for controllable 3D; optional only with consent and budget approval.

## Rejected assets
No procedural demo, mesh, screenshots, scripts or motion preview from v1.4 may be used. The approved CGI PNG is the sole visual reference.

## Execution
Treat the above as a refinement of Phase 0. First inspect the reference, compare practical 3D pipelines, then implement the strongest feasible local option. Do not ask general discovery questions first. Test in local viewer, then actual authorized Claude MCP host. Native global embedding remains host-dependent. State the actual blockers explicitly and do not misrepresent success. Preserve all prior NeuroCinema requirements.
