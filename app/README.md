# NeuroCinema — app locale minima (Q04/Q05)

È la configurazione «A» di `docs/02_ARCHITECTURE.md`: CLI, cartelle e un viewer autenticato. Usa solo Node 24, senza dipendenze npm. Due account isolati, ognuno con una libreria privata; player con seek (Range/206) e traccia WebVTT. Modello di minaccia: `research/05_THREAT_MODEL.md`.

```
node app/server.mjs                     # http://127.0.0.1:8380, solo locale
node app/cli.mjs create-account <utente>               # password da stdin (≥ 12 caratteri)
node app/cli.mjs create-account <utente> --generate    # account di test: password in app/data/test_credentials.json (0600)
node app/cli.mjs import <utente> video.mp4 --title "…" [--captions f.vtt] [--burned-subtitles] [--source "…"]
node app/test/b05.mjs                   # test B05 su server reale e dati temporanei → app/evidence/b05_report.json
```

## Fonti (Q06 nel web, 24/12 sera)
Sezione «Le tue fonti»:
- **Caricamento** di PDF o `.tex` (`POST /api/sources`, al massimo 50 MB, CSRF e sessione obbligatori), con elenco dei documenti e ricerca (`/api/sources/search`).
- **Elaborazione:** l'ingestion gira in coda, uno alla volta, in un sottoprocesso con argomenti separati, mai in una shell. L'account viene solo dalla sessione.
- **Errori:** messaggi in italiano, senza percorsi; i file temporanei vengono cancellati sempre.
- **Risultati:** citano titolo e pagina, e mostrano un avviso se il passo contiene istruzioni rivolte a un'AI.

## Accesso remoto (Q02: l'amico si collega da remoto)
L'app resta su 127.0.0.1; l'HTTPS lo fornisce una rete privata. Passi per Riccardo (installazione e account sono suoi):
1. Installa Tailscale sul Mac (sito ufficiale o Mac App Store) e accedi con il tuo account.
2. Nella console di Tailscale attiva MagicDNS e i certificati HTTPS.
3. Pubblica l'app solo nella rete privata: `tailscale serve --bg 8380`. La sintassi va verificata con `tailscale serve --help`, perché cambia tra le versioni. Non usare `tailscale funnel`, che la renderebbe pubblica su internet.
4. Avvia l'app indicando il nome HTTPS del Mac:
   `APP_PUBLIC_ORIGIN=https://<nome-mac>.<tailnet>.ts.net APP_TRUST_PROXY=1 node app/server.mjs`
5. Condividi solo questo Mac con l'amico (funzione «Share» della console). L'amico installa Tailscale con il suo account e apre l'indirizzo HTTPS.
6. Crea il suo account nell'app: `node app/cli.mjs create-account <nome>`. La password la sceglie lui e può cambiarla dall'app (sezione «Cambia password»); `node app/cli.mjs set-password <nome>` è il reset dal Mac che ospita l'app.

## Stato
- **Test B05:** 81/81 PASS (dal 26/12 anche 11 sul tutor); prima 71/71 (12 sugli esercizi, 6 sul cambio password, 6 sulla modalità remota dietro HTTPS). In passato 47/47, di cui 12 sugli upload: PDF falso rifiutato senza percorsi, 413, CSRF, login, doppioni, isolamento di elenco e ricerca, segnalazione delle istruzioni, `.tex` dell'altro account, nessun file temporaneo rimasto. Nella prima versione dei test erano 35/35 su un server reale. I test sono stati verificati con due bug inseriti apposta (CSRF disattivato e IDOR sui media), che fanno fallire 10 test. Le verifiche coprono: isolamento fra account (ID diretti, HEAD, Range, cancellazione), traversal, CSRF, DNS rebinding, header di sicurezza, Range, limite del corpo, logout, scadenza, cookie falsi, cestino, throttling, assenza di password in chiaro, permessi dei file e assenza di segreti nei log.
- **Prova nel browser:** login, libreria, riproduzione e seek di B01 (162 s), traccia di 40 cue.
- **Dati:** `app/data/` (ignorato da git). Account dimostrativi `demo_a` (con B01) e `demo_b` (vuoto). Le loro password generate sono in `test_credentials.json`; non sono account reali.
- **Import:** clone APFS copy-on-write, che non consuma altro disco. Il media importato resta indipendente da `studio/evidence`.

## Non ancora fatto
- **Account reali:** da creare con password scelte da Riccardo e dall'amico.
- **Accesso remoto:** pronto lato app (`APP_PUBLIC_ORIGIN`); manca l'attivazione di Tailscale, che spetta a Riccardo.
- **Coda di render** (job, retry, cancellazione), **memoria**, **export** e **backup**. Il tutor nell'interfaccia c'è dal 26/12 (`tutor/README.md`, Q27b). L'interfaccia delle fonti non è ancora stata provata nel browser.
- **iPad:** non provato.
- **Autenticazione:** solo primitive `node:crypto` (scrypt). Una libreria mantenuta va valutata quando si potranno installare pacchetti.
