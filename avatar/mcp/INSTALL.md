# Connettore «Gabriele · avatar AI» — installazione reversibile (A08)

**Applicato il 24/12/2026 su consenso esplicito di Riccardo** («Sì, registralo»), solo in Claude Desktop. Nessuna DOM injection, nessun hook sulle altre chat.

Stato attuale:
- Progetto in `~/NeuroCinema/neurocinema/` (cartella permanente scelta da Riccardo). Ambiente della voce in `~/NeuroCinema/runtime/omnivoice/` (`venv/` con le versioni di `requirements.lock.txt`, `hf/` con i pesi alla revisione 8fb0b75, SHA-256 verificati).
- `~/Library/Application Support/Claude/claude_desktop_config.json`: aggiunta solo la voce `mcpServers.gabriele-companion` (comando `/usr/local/bin/node`, server `~/NeuroCinema/neurocinema/avatar/mcp/server.mjs`, variabili `GABRIELE_OMNI_PY` e `OMNIVOICE_MLX_MODEL`). Backup: `Application` nella stessa cartella.
- Rollback consigliato: togliere solo la voce, perché l'app riscrive da sé altre preferenze nello stesso file e il backup ne conterrebbe una versione vecchia:
  `python3 -c "import json,os;p=os.path.expanduser('~/Library/Application Support/Claude/claude_desktop_config.json');d=json.load(open(p));d.get('mcpServers',{}).pop('gabriele-companion',None);json.dump(d,open(p,'w'),indent=2,ensure_ascii=False)"`, poi riavviare Claude. Disinstallazione completa: rollback più `rm -rf ~/NeuroCinema/runtime`.
- Da verificare dopo il riavvio di Claude Desktop (A07, A08, A15): connettore visibile, scheda inline in una chat nuova pertinente, nessuna attivazione in una chat non pertinente, solo testo da disattivato.

Prerequisiti:
- Il progetto deve stare in una cartella durevole. La cartella attuale è quella creata dall'app per questa sessione e sparisce se la sessione viene cancellata: un connettore che punta lì smetterebbe di funzionare.
- Node 24 o successivo. Python con `tools/.venv` (Kokoro, sempre necessario per i tempi del lip-sync) e, per la voce OmniVoice, il venv mlx-audio con i pesi alla revisione 8fb0b75 (vedi `PHASE_ZERO_STATUS.md`, Avvio). Senza le due variabili `env` il server usa Kokoro; senza voce la scheda funziona con solo testo.
- Anche il venv e i pesi OmniVoice ora stanno in una cartella temporanea della sessione: vanno ricreati in una cartella durevole.

Il server è stdio e senza dipendenze: `node <progetto>/avatar/mcp/server.mjs`. Avvia da sé il server degli asset su 127.0.0.1:8377, oppure usa quello già attivo.

## Claude Desktop (chat)
File: `~/Library/Application Support/Claude/claude_desktop_config.json`.
1. Backup: `cp ~/Library/Application\ Support/Claude/claude_desktop_config.json ~/Library/Application\ Support/Claude/claude_desktop_config.backup-$(date +%Y%m%d%H%M).json`
2. Aggiungere, senza toccare le altre voci, sotto `mcpServers`:
```json
"gabriele-companion": {
  "command": "node",
  "args": ["<progetto>/avatar/mcp/server.mjs"],
  "env": {
    "GABRIELE_OMNI_PY": "<omni-venv>/bin/python",
    "OMNIVOICE_MLX_MODEL": "<hf-cache>/models--mlx-community--OmniVoice-bf16/snapshots/8fb0b754cad788aaefec690cd55c207e8a628f85"
  }
}
```
3. Riavviare Claude Desktop e aprire una chat nuova pertinente, una non pertinente e una con il companion disattivato (`set_gabriele_companion`).
4. Rollback: rimuovere solo la voce `gabriele-companion` oppure ripristinare il backup; riavviare.

## Claude Code
- Solo per il progetto: `claude mcp add --scope project gabriele-companion -- node <progetto>/avatar/mcp/server.mjs`. Scrive `.mcp.json` nel progetto e chiede l'approvazione al primo avvio.
- Per l'utente (globale): `--scope user` al posto di `--scope project`.
- Rollback: `claude mcp remove gabriele-companion --scope project` (o `user`).
- Il rendering inline delle MCP Apps in Claude Code non è documentato: da verificare; altrimenti testo e visore locale.

## Cosa verificare dopo l'installazione
- La scheda appare inline nel messaggio, accanto al contributo, non in un pannello laterale.
- Il 3D carica davvero. L'host potrebbe bloccare la rete locale (D46): in quel caso la scheda mostra il ponte solo testo con l'avviso «Avatar 3D non disponibile: solo testo», e serve il pacchetto via MCP.
- L'audio parte solo dopo un clic; Muto, Stop e Riascolta funzionano.
- Nessuna attivazione in una chat non pertinente; con il companion disattivato, solo testo.

## Dati e cancellazione
Generati in locale: `avatar/build/speech/mcp/` (voci), `avatar/build/.card_token` (token, permessi 600), `avatar/build/companion_disabled` (interruttore). Cancellazione: `rm -rf avatar/build/speech/mcp avatar/build/.card_token avatar/build/companion_disabled`. Il server non invia nulla in rete.
