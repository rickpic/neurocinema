# Q32 — Modello di minaccia minimo (24/12/2026)

Serve all'app locale minima (`app/`, Q04/Q05). Riguarda la configurazione di default: un solo Mac, server legato a 127.0.0.1, due account. **Q02 decisa il 24/12 sera: l'amico accede da remoto.** Vedi la sezione «Accesso remoto» in fondo.

## Cosa proteggiamo
| Bene | Perché conta |
|---|---|
| Fonti private di ciascun account (PDF, appunti), produzioni, media, sottotitoli | Separazione richiesta da P01/B05: B non deve vedere né dedurre nulla di A. |
| Memoria di apprendimento (evidenze, stato) | Dato personale; correggibile ed eliminabile per account (P09). |
| Credenziali e sessioni | Chi le ottiene diventa l'altro utente. |
| Integrità dei video | Un video alterato insegna cose false: i media sono immutabili e con hash. |

## Chi può attaccare (default locale)
1. **L'altro account, onesto ma curioso:** prova ID diretti, URL di media copiati, cancellazioni, esportazioni.
2. **Una pagina web aperta nello stesso browser:**
   - richieste cross-site verso 127.0.0.1 (CSRF);
   - DNS rebinding, cioè un dominio esterno fatto risolvere a 127.0.0.1;
   - incorporamento in un iframe (clickjacking).
3. **Contenuto non fidato dentro le fonti** (PDF o repository con istruzioni nascoste): è un rischio futuro, che arriva con l'ingestion (Q06) e il tutor (Q27).
4. **Un altro processo locale** dello stesso utente macOS: fuori scope. Ha già accesso ai file; lo mitighiamo solo con permessi 0600/0700 sui dati.

Fuori scope per ora: attaccanti in rete (il server non ascolta fuori da 127.0.0.1) e furto fisico del Mac (lo copre FileVault, da verificare con Riccardo).

## Controlli e test (B05)
| Minaccia | Controllo | Test in `app/test/b05.mjs` |
|---|---|---|
| ID diretti, IDOR | La cartella dei media si ricava dalla sessione, mai dall'URL. Gli ID sono opachi da 128 bit e validati con una regex. Risponde 404 anche quando l'oggetto esiste ma è di altri. | B legge, scarica e cancella i media di A: 404, e A li conserva. |
| Path traversal | Per i file non si usano mai percorsi forniti dall'utente: solo nomi fissi (`video.mp4`, `captions.vtt`). | `..`, `%2e%2e`, barre codificate: 404. |
| CSRF | Cookie `SameSite=Strict`. Ogni scrittura richiede `Origin` uguale all'app e un header `X-CSRF` legato alla sessione. | DELETE senza token o con `Origin` estraneo: 403. |
| DNS rebinding | Un header `Host` diverso da 127.0.0.1 o localhost con la porta giusta viene rifiutato. | `Host: evil.example`: 421. |
| Clickjacking, XSS | CSP `default-src 'self'` e `frame-ancestors 'none'`; nosniff; niente HTML inserito senza escape. | Header presenti. |
| Password deboli o rubate | scrypt di Node/OpenSSL (N = 2¹⁵, r = 8) con salt, confronto a tempo costante. Un utente inesistente paga lo stesso costo. Limite di 5 errori al minuto. | Errore uguale per utente inesistente e password sbagliata; il sesto tentativo riceve 429. |
| Sessioni | Token casuali da 256 bit, conservati solo come hash, con scadenza per inattività e assoluta. Il logout le invalida. | Scadenza, logout, flag del cookie. |
| Segreti nei log | Mai token, password o percorsi completi nei log o nelle risposte. | Il log del server viene cercato per password e token: zero occorrenze. |
| Esposizione di rete | `listen('127.0.0.1')`. | L'indirizzo dichiarato è 127.0.0.1. |
| Cancellazione accidentale | Il DELETE sposta l'elemento nel cestino dell'account; niente cancellazione definitiva dall'interfaccia. | Il media cancellato non viene più servito ed è nel cestino. |

## Limiti noti, onestamente
- **HTTP in chiaro su loopback:** il cookie non ha il flag `Secure`. Va bene solo finché il traffico resta su 127.0.0.1. Prima di qualunque accesso dell'amico da un'altra macchina servono HTTPS o una rete privata autorizzata, e prima di esporre qualunque cosa va chiesto a Riccardo.
- **Sessioni solo in memoria:** un riavvio disconnette tutti. È una scelta sicura, non un difetto.
- **Libreria di autenticazione:** niente pacchetti esterni (nessun download autorizzato). Si usano solo le primitive di `node:crypto`. Prima dell'uso reale, da rivalutare: una libreria mantenuta (per esempio con Argon2id) e la revisione del codice.
- **Ancora da coprire nei test B05:** upload e zip malevoli, prompt injection nei PDF, job queue (race, crash, retry), export e backup, disco pieno.

## Accesso remoto (Q02 = remoto, 24/12 sera)
**Scelta proposta:** una rete privata cifrata (Tailscale) più HTTPS con certificato automatico (`tailscale serve`).
- **Non scelto:** port forwarding sul router, perché espone l'IP di casa a internet. Nemmeno un tunnel pubblico: chiunque abbia l'URL arriverebbe alla pagina di login.
- **Come funziona:** l'app resta in ascolto su 127.0.0.1. Il proxy di Tailscale riceve in HTTPS solo dai dispositivi della rete privata o da quelli con cui Riccardo condivide il Mac, e inoltra in locale.

Nuove minacce e controlli:
| Minaccia | Controllo | Test |
|---|---|---|
| Traffico in chiaro fuori dal Mac | HTTPS del proxy, cookie `Secure`, HSTS | `remote_login_with_public_origin`, `remote_hsts` |
| Host o origine falsificati | Si accetta solo l'host pubblico configurato (`APP_PUBLIC_ORIGIN`, solo https e senza path) | `remote_foreign_host_still_421`, `remote_foreign_origin_still_403`, `remote_rejects_non_https_origin` |
| Un utente che sbaglia blocca l'altro (dietro il proxy l'IP è sempre 127.0.0.1) | Throttling per client sull'utente del proxy (`Tailscale-User-Login`), accettato solo da loopback e solo con `APP_TRUST_PROXY=1` | `remote_throttle_per_client` |
| Accesso di chi non è invitato | Due livelli: rete privata (condivisione del solo Mac) e login dell'app | (configurazione di Tailscale: non testabile qui) |

Limiti e cose da fare:
- Tailscale è un servizio esterno: vede i metadati di connessione, non il contenuto cifrato. Account e installazione li fa Riccardo; il piano gratuito va verificato sul sito.
- Il Mac deve essere acceso e sveglio perché l'amico possa collegarsi.
- Manca il cambio password dall'app: oggi la password di un account la sceglie chi lo crea da riga di comando.
