# 🧾 Spesa a Due

**Fotografa gli scontrini, dividi le spese di casa a metà e scopri dove vanno i soldi.**

Una web app installabile su iPhone e Android, pensata per due persone che vivono insieme. Fai una foto allo scontrino: l'AI legge ogni riga, la mette in una categoria (alimentari, pulizia, igiene…) e l'app tiene il conto di chi deve cosa, come Tricount.

Disponibile in **italiano, français ed English**.

<p align="center">
  <img src="docs/screenshot-home.png" width="250" alt="Saldo e spese del mese">
  <img src="docs/screenshot-editor.png" width="250" alt="Controllo dello scontrino letto dall'AI">
  <img src="docs/screenshot-install.png" width="250" alt="Invito a installare l'app">
</p>

## Cosa fa

- 📷 **Foto → righe.** Scatti una foto, oppure ne scegli fino a 4 per gli scontrini lunghi. L'AI legge negozio, data, totale e ogni articolo, sconti compresi.
- 🏷️ **10 categorie.** Alimentari, bevande, snack, pasti pronti, pulizia, igiene, casa, farmacia, animali, altro. Quando correggi una categoria, l'app se lo ricorda per i prossimi scontrini.
- ⚖️ **Divisione riga per riga, a metà o come preferite.** Ogni riga è in comune per default. Con un tocco la segni come personale (es. il rasoio di lui) e resta fuori dalla divisione. Le spese comuni si dividono 50/50 oppure, per esempio, 60/40 in base allo stipendio. Si può anche cambiare la divisione di un singolo scontrino.
- 💸 **Saldo stile Tricount**, per esempio "Giulia deve a Luca CHF 43.20", con l'arrotondamento ai 5 centesimi per i franchi. Registri i pagamenti (Twint, contanti, bonifico) e il saldo si azzera.
- 🎯 **Budget per categoria.** Impostate un limite mensile, per esempio 40 CHF di snack. Le barre mostrano quanto resta e l'app avvisa quando arrivate all'80% o superate il limite.
- 📊 **Analisi.** Ultimi 6 mesi, categorie confrontate con il mese prima, prodotti su cui spendete di più, spesa per negozio.
- 📈 **Storico prezzi.** Per ogni prodotto comprato più volte: ultimo prezzo, variazione nel tempo, grafico e negozio più conveniente. Per frutta e verdura a peso il confronto è al kg. Si può cercare un prodotto.
- 🔄 **In tempo reale su due telefoni.** Ognuno ha il suo account e vedete gli stessi dati.
- 📲 **Installabile.** All'apertura propone l'installazione sulla schermata Home, su iPhone (con le istruzioni per Safari) e su Android (con il pulsante "Installa").
- 🌍 **Tre lingue** (IT/FR/EN), più valuta a scelta (CHF, EUR, USD, GBP) ed esportazione CSV.

## Quanto costa

**Niente**, con i piani gratuiti di questi servizi:

| Servizio | A cosa serve | Piano gratuito |
|---|---|---|
| **GitHub** | contiene il codice | gratis |
| **Cloudflare Pages** | pubblica l'app su internet (`tuo-nome.pages.dev`) | gratis, traffico illimitato |
| **Supabase** | database, login, sincronizzazione, funzione AI | gratis: 500 MB di database, 2 progetti |
| **Google Gemini API** | legge le foto degli scontrini | gratis entro i limiti giornalieri, senza carta di credito |

> ⚠️ Da sapere: un progetto Supabase gratuito **va in pausa dopo 7 giorni senza utilizzo**. Si riattiva con un clic dalla dashboard, e se usate l'app ogni settimana non succede. Con il piano gratuito di Gemini, Google può usare i dati inviati per migliorare i suoi modelli. Se non vi va bene, usate un piano a pagamento o un altro provider (vedi [Cambiare AI](#-cambiare-il-provider-ai)). Leggere uno scontrino con un modello economico costa meno di un centesimo.

---

## 🚀 Installazione passo passo (circa 20 minuti)

Ti servono un account **GitHub**, **Supabase**, **Cloudflare** e **Google** (per la chiave Gemini), tutti gratuiti. Non serve installare niente sul computer: si fa tutto dal browser.

> Le dashboard di questi servizi cambiano spesso aspetto. Se un pulsante ha un nome leggermente diverso da quello scritto qui, cerca quello più simile.

### 1. Copia il progetto sul tuo GitHub

1. Apri la pagina di questo repository su GitHub.
2. Clicca **Fork** in alto a destra, poi **Create fork**.
   Ora hai la tua copia in `github.com/TUO-NOME/spesa-a-due`.

### 2. Crea il progetto Supabase

1. Vai su [supabase.com](https://supabase.com) e accedi (puoi usare l'account GitHub).
2. Clicca **New project**.
   - **Name:** `spesa-a-due`
   - **Database password:** generane una e salvala in un posto sicuro
   - **Region:** la più vicina a te (es. *Central EU – Frankfurt*, o *Zurich* se disponibile)
3. Clicca **Create new project** e aspetta 1–2 minuti.

### 3. Crea le tabelle del database

1. Nel menu a sinistra apri **SQL Editor**.
2. Clicca **New query**.
3. Apri il file [`supabase/schema.sql`](supabase/schema.sql) di questo repository, copia **tutto** il contenuto e incollalo nell'editor.
4. Clicca **Run**. Deve comparire *"Success. No rows returned"*.

Questo crea le tabelle (case, membri, scontrini, pagamenti, regole di categoria) e le **regole di sicurezza**: ogni persona vede solo i dati della propria casa.

### 4. Prendi una chiave API per l'AI (Gemini, gratis)

1. Vai su [aistudio.google.com](https://aistudio.google.com) e accedi con un account Google.
2. Clicca **Get API key**, poi **Create API key**.
3. Copia la chiave (inizia con `AIza…`). **Non condividerla e non metterla nel codice.**

### 5. Pubblica la funzione che legge gli scontrini

La funzione gira sui server di Supabase e tiene nascosta la chiave dell'AI.

1. In Supabase apri **Edge Functions** nel menu a sinistra.
2. Clicca **Deploy a new function** e scegli **Via Editor**.
3. Come nome scrivi esattamente **`scan-receipt`**. È importante: l'app la cerca con questo nome.
4. Cancella il codice di esempio, incolla tutto il contenuto di [`supabase/functions/scan-receipt/index.ts`](supabase/functions/scan-receipt/index.ts) e clicca **Deploy function**.
5. Sempre in **Edge Functions**, apri la sezione **Secrets** e aggiungi:

   | Name | Value |
   |---|---|
   | `AI_PROVIDER` | `gemini` |
   | `AI_API_KEY` | la chiave copiata al punto 4 |

   Facoltativo: `AI_MODEL` per scegliere un modello preciso. Senza, la funzione usa `gemini-flash-latest`, che punta sempre all'ultimo modello Flash.

<details>
<summary>In alternativa, con la riga di comando (per sviluppatori)</summary>

```bash
npx supabase login
npx supabase link --project-ref IL_TUO_PROJECT_REF
npx supabase functions deploy scan-receipt
npx supabase secrets set AI_PROVIDER=gemini AI_API_KEY=AIza...
```
</details>

### 6. Collega l'app al tuo Supabase

1. In Supabase apri **Project Settings** (l'ingranaggio in basso a sinistra).
2. Copia il **Project URL** (sezione *Data API*, oppure dal pulsante **Connect** in alto), ad esempio `https://abcdefghijklm.supabase.co`.
3. Nella sezione **API Keys** copia la **publishable key** (`sb_publishable_…`), o in alternativa la chiave **anon** (`eyJ…`).
   ⚠️ **Non** usare mai la *secret* o la *service_role* key.
4. Su GitHub, nel tuo fork, apri `public/js/config.js` e clicca l'icona della **matita** (Edit).
5. Incolla i due valori tra le virgolette:
   ```js
   window.SPESA_CONFIG = {
     SUPABASE_URL: "https://abcdefghijklm.supabase.co",
     SUPABASE_ANON_KEY: "sb_publishable_xxxxxxxx"
   };
   ```
6. Clicca **Commit changes…**, poi di nuovo **Commit changes**.

> La chiave publishable/anon è fatta per stare nel codice del browser: la sicurezza la garantiscono le regole del punto 3. Se preferisci non metterla su GitHub, lascia `config.js` vuoto: al primo avvio l'app chiederà URL e chiave e li salverà sul telefono. Ma andranno inseriti su ogni dispositivo.

### 7. Pubblica l'app con Cloudflare Pages

1. Vai su [dash.cloudflare.com](https://dash.cloudflare.com) e crea un account gratuito.
2. Apri **Workers & Pages**, poi **Create application** → **Pages** → **Connect to Git**.
3. Collega GitHub e scegli il tuo repository `spesa-a-due`.
4. Nelle impostazioni di build:
   | Campo | Valore |
   |---|---|
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | *(lascia vuoto)* |
   | Build output directory | **`public`** |
5. Clicca **Save and Deploy**. Dopo circa un minuto avrai un indirizzo come `https://spesa-a-due-xyz.pages.dev`.

Da ora, ogni modifica salvata su GitHub viene pubblicata automaticamente.

### 8. Configura gli indirizzi di accesso in Supabase

Serve perché le email di conferma e di recupero password riportino alla tua app.

1. In Supabase apri **Authentication** → **URL Configuration**.
2. **Site URL:** il tuo indirizzo Cloudflare, es. `https://spesa-a-due-xyz.pages.dev`
3. In **Redirect URLs** clicca **Add URL** e inserisci `https://spesa-a-due-xyz.pages.dev/**`
4. Salva.

**Consigliato:** in **Authentication** → **Sign In / Providers** → **Email** puoi disattivare **Confirm email**. Così ci si registra senza aspettare l'email di conferma. Il servizio email gratuito di Supabase invia pochi messaggi all'ora e a volte finisce nello spam.

### 9. Usala! 🎉

1. Apri il tuo indirizzo `…pages.dev` sul telefono.
2. L'app ti propone di **installarla**:
   - **Android (Chrome):** tocca **Installa**.
   - **iPhone (Safari):** tocca **Condividi** ⬆️, poi **Aggiungi alla schermata Home**.
3. **Crea un account**, poi **Crea una nuova casa** con i vostri due nomi e la valuta.
4. Nella schermata principale trovi il **codice di invito** (6 caratteri): mandalo al partner con **Condividi il codice**.
5. Il partner apre lo stesso indirizzo, crea il suo account, sceglie **Ho un codice di invito** e lo inserisce.

Fatto: fotografate gli scontrini con il pulsante blu al centro.

---

## 🔄 Aggiornare un'installazione esistente

Quando arriva una nuova versione:

1. **App:** se hai fatto un fork, su GitHub clicca **Sync fork** → **Update branch**. Cloudflare pubblica la nuova versione da solo.
2. **Database:** riesegui tutto [`supabase/schema.sql`](supabase/schema.sql) nel SQL Editor. È sicuro: aggiunge solo ciò che manca e non cancella i dati.
3. **Funzione AI:** se la nuova versione modifica `supabase/functions/scan-receipt/index.ts`, apri la funzione in Supabase (Edge Functions → `scan-receipt` → **Code**), incolla il nuovo codice e clicca **Deploy**.

---

## 🤖 Cambiare il provider AI

La funzione `scan-receipt` supporta tre provider. Basta cambiare i **Secrets** in Supabase (Edge Functions → Secrets), senza toccare il codice:

| Provider | `AI_PROVIDER` | Dove prendere la chiave (`AI_API_KEY`) | `AI_MODEL` predefinito |
|---|---|---|---|
| Google Gemini | `gemini` | [aistudio.google.com](https://aistudio.google.com) | `gemini-flash-latest` |
| OpenAI | `openai` | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | `gpt-4o-mini` |
| Anthropic Claude | `anthropic` | [console.anthropic.com](https://console.anthropic.com) | `claude-haiku-5-5` |

OpenAI e Anthropic sono a pagamento: devi caricare un credito. Il costo per scontrino resta di frazioni di centesimo. I nomi dei modelli cambiano nel tempo: se compare un errore tipo *model not found*, imposta in `AI_MODEL` un modello attuale indicato nella documentazione del provider. Deve essere un modello che legge le immagini.

---

## 🛠️ Risoluzione dei problemi

Quando la lettura fallisce, l'app mostra una riga **Dettaglio** con il codice dell'errore:

| Dettaglio | Cosa significa | Come risolvere |
|---|---|---|
| `missing_ai_key` | manca la chiave dell'AI | aggiungi il secret `AI_API_KEY` (punto 5) |
| `ai_error: … 400/403` | chiave sbagliata o non abilitata | ricrea la chiave e aggiorna il secret |
| `ai_error: … 404` / *model not found* | il nome del modello non esiste più | imposta `AI_MODEL` con un modello attuale |
| `ai_error: … 429` | limite gratuito raggiunto | aspetta qualche minuto o il giorno dopo |
| `network` / `http` | la funzione non risponde | controlla che si chiami esattamente `scan-receipt` e sia pubblicata |
| `unauthorized` | sessione scaduta | esci e rientra nell'app |

**Altri problemi frequenti**

- **"Impossibile caricare i dati" dopo qualche settimana di pausa:** il progetto Supabase è in pausa. Apri la dashboard e clicca **Restore project**.
- **Non arriva l'email di conferma:** guarda nello spam, oppure disattiva *Confirm email* (punto 8).
- **Su iPhone non compare "Aggiungi alla schermata Home":** apri l'indirizzo con **Safari**.
- **L'app non si aggiorna dopo una modifica:** chiudila del tutto e riaprila. Il service worker scarica sempre prima la versione nuova.
- **"permission denied" nel database:** riesegui `supabase/schema.sql` nel SQL Editor (è sicuro rieseguirlo).

---

## 📁 Struttura del progetto

```
spesa-a-due/
├── public/                      ← l'app pubblicata da Cloudflare Pages
│   ├── index.html
│   ├── css/styles.css
│   ├── js/config.js             ← URL e chiave del tuo Supabase
│   ├── js/i18n.js               ← traduzioni IT / FR / EN e categorie
│   ├── js/app.js                ← logica dell'app
│   ├── manifest.webmanifest     ← nome e icone per l'installazione
│   ├── sw.js                    ← service worker (installazione e cache)
│   └── icons/
├── supabase/
│   ├── schema.sql               ← tabelle, sicurezza, inviti
│   └── functions/scan-receipt/index.ts  ← funzione che legge lo scontrino con l'AI
└── docs/                        ← immagini del README
```

Nessuna build e nessun `npm install`: sono file statici HTML, CSS e JavaScript. Per provarla sul computer:

```bash
cd public && python3 -m http.server 8080
# poi apri http://localhost:8080
```

## 🌍 Aggiungere una lingua

1. In `public/js/i18n.js` copia il blocco `en` dentro `I18N` e quello dentro `CAT_TEXT`, e traducili.
2. Aggiungi la lingua in `LANGS`, es. `de: "Deutsch"`.
3. In `supabase/functions/scan-receipt/index.ts` aggiungi la lingua in `LANG_NAME`, così l'AI scrive i nomi dei prodotti in quella lingua.

## 🔒 Privacy e sicurezza

- Le **regole di sicurezza del database** (Row Level Security) fanno sì che ogni utente possa leggere e modificare solo i dati della propria casa.
- La **chiave dell'AI** resta nei secret di Supabase e non arriva mai al browser. La funzione risponde solo agli utenti registrati della tua app.
- Le **foto non vengono salvate**: vengono inviate all'AI, lette e scartate. Nel database restano solo le righe dello scontrino.

## Licenza

MIT: usala, modificala e condividila liberamente.
