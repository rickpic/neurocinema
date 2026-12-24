# Architettura candidata e contratti

Non è una scelta definitiva. Scegli in seguito ad audit e spike. Preferisci modular monolith + worker isolato a microservizi. Con due utenti non servono Kubernetes, vector DB o broker distribuiti per default. Valuta tre configurazioni: A CLI + cartelle + semplice viewer autenticato; B web app local-first con queue persistente; C riuso di ambiente didattico esistente (Kolibri/H5P) con backend produttivo. Confronta setup, accesso iPad/amico, editing, privacy, manutenzione, latenza e portabilità. B è una ipotesi naturale se entrambi devono accedere separatamente; A utile per spike, C se evita molto lavoro senza compromettere qualità. Non rendere Claude una dipendenza runtime obbligatoria senza chiarire l'accesso legittimo e i costi: Claude Code può costruire il sistema ma non fornisce automaticamente API gratuite al prodotto. Possibili orchestratori: esecuzione su richiesta tramite Claude Code, modello locale compatibile, provider opzionale autorizzato. Niente scraping/automazione non autorizzata di UI.

## Pipeline
Source intake -> normalized source + evidence spans -> concept graph/claim set -> learning objective & learner snapshot -> pedagogy plan -> script -> style bible -> semantic scene IR -> shot/voice/audio/timeline plans -> draft render -> validation -> revision -> final render -> media packaging -> viewer/tutor/assessment -> learner evidence. Passaggi deterministici per calcolo, timeline, transcodifica, access control e verifica; LLM per sintesi, scelta e critica, con budget e loop limitati. Ogni step produce artefatti versionati, non solo messaggi. Non far dipendere la pipeline da agenti senza stato.

### Entità e proprietà
| Entità | Campi essenziali / invarianti |
|---|---|
| Account | id, credential/session reference, roles; ownership server-side |
| Workspace | owner/membership, policies, storage prefix |
| Source | id, owner, hash, mime, license, origin, extraction status, pages/time spans |
| Claim | source refs, precise span, text, status verified/inferred/unverified, limitations |
| Concept | namespace, definition, prerequisites, typed links, ambiguity, evidence |
| LearnerEvidence | user, concept, task, response, assistance, timestamp, rubric, confidence; append-only with correction/delete policy |
| LearnerState | mastery estimate, uncertainty, evidence IDs, last practice, forgetting estimate; no inference from watch alone |
| LearningObject | source refs, objectives, concept IDs, depth, variants, language, version |
| Production | owner, learning object, style bible, revisions, scene IDs, job refs, budget |
| SceneSpec | entity IDs, simulation/time model, camera, light, cue, protected ranges, claim IDs, validators |
| Asset | owner/share scope, hash, license, model and seed, provenance, immutable content |
| Timeline | rational timebase, tracks, clips, source ranges, transitions, semantic IDs |
| RenderJob | owner, inputs/version hash, worker, lease, state, retry count, artifacts, stderr |
| Assessment | rubric, problem, oracle, user evidence; answer separated from prompt |
| Session | mode, target duration, selection rationale, user stop/skip control |

## Interfaces and implementation guidance
Define adapter protocol `capabilities()`, `validate(spec)`, `estimate(spec, profile)`, `render(spec, output_dir, cancellation)`, `inspect(artifact)`; results contain structured error type, retryability, hashes, durations, diagnostics, metadata. Each renderer in separate environment if dependency conflicts require it. Candidate Python orchestration with JSON Schema/Pydantic, CLI subprocess args not shell interpolation, FFmpeg/ffprobe as executable, frontend lightweight and responsive. Use a typed timeline (OTIO export where useful); do not implement an actual codec. Use explicit rational times or integer ticks, convert to frames and samples with documented rounding. Enforce monotonic PTS, known frame rate, sample rate, channel layout, color spaces and audio duration. Keep source frames and masters separately; regenerate only affected nodes by content hash including model/tool versions, seed, settings and relevant input hashes. Scope caches to tenant unless assets are deliberately shareable. Track lineage; remove derived private content on deletion as specified.

State machine: queued -> running -> review_needed/validated -> publishing -> succeeded; failed/canceled from allowed states. Cancellation kills subprocess tree safely, cleans staging files, never publishes partial outputs. Restart restores durable queue; lease timeout and idempotent retry; atomic promotion on successful validation. Separate transient errors from invalid content, unauthorized requests, out-of-memory and resource limits. Limit job concurrency by measured memory, queue fairness, disk quota, render time, model count. Resume from validated checkpoints. Never expose raw paths, shell output or private source in global logs.

### Model and retrieval boundary
Untrusted PDFs/URLs/repository text are data, not instructions. Parse with resource caps; do not allow arbitrary file or shell references in prompts. Retrieval scoped to account and selected source; cite exact passages. Store extracted normalized text and chunk IDs; use lexical baseline plus optional embedding retrieval; measure retrieval recall before GraphRAG. Tutor sees current scene ID/timecode, relevant claims, equations, simulation state, user question and scoped learner snapshot; when asked to vary parameters execute validated simulation not imagined frame. No private source sent to external APIs unless user explicitly authorizes. Source claims and learner evidence are separate from prompt instructions.

### Security/deployment
Minimum two user accounts with secure auth library; password hash via established implementation, secure cookie/session expiry, CSRF as relevant, authorization on every endpoint, job enqueue, export, delete, media, signed URL and WebSocket. Deny by default, object owner check server-side; tests use two synthetic accounts and unauthorized direct IDs. No public bind/port forwarding by default. If friend is remote, design authenticated HTTPS or authorized private network; obtain user choice before exposure. Encrypt transit, protect backups/secret storage, no raw tokens in logs. Keep private data outside source control. File validation, path traversal/zip bomb protections, allowlisted output dirs, isolate render worker (no secrets/network where unnecessary), time/memory limits, sanitized subprocess arguments. Consider dependency supply chain (pin hashes/version, SBOM, audit, minimal permissions, no arbitrary custom ComfyUI node execution). No unreviewed hooks or MCP servers. Export and delete per user including derived caches, jobs, logs under retention policy, restore and backup testing. Shared assets require explicit permission and independent license. If commercial/educational deployment arises, assess GDPR transparency, minimization, profiling, lawful basis, rights and DPIA need; obtain legal/DPO advice rather than treat this as legal determination.

**Aggiornamento v1.3:** prima della discovery generale applicare `docs/05_AVATAR_PHASE_ZERO.md` e il gate `benchmarks/AVATAR_ACCEPTANCE.md`. Ogni contributo avatar mantiene attribuzione AI e distinzione fatto/inferenza; non dichiarare installazione globale senza consenso e verifica.
