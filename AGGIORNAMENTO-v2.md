# Spesa a Due — aggiornamento 2.0

## Prima di iniziare
Questa versione conserva la configurazione Supabase pubblica già presente nel tuo ZIP. Non contiene chiavi API AI private. Si presume che la casa esistente e tutti gli importi storici siano in CHF: se in passato avete salvato importi in EUR o in altre valute senza convertirli, bisogna correggerli separatamente. Non rinominare altre valute in CHF.

1. Esporta o fai un backup dei dati Supabase e conserva il vecchio ZIP / commit GitHub.
2. Apri il **tuo progetto Supabase → SQL Editor → New query**. Copia tutto `supabase/migrations/v2.sql`, incolla e premi Run. La migrazione aggiunge campi e una tabella con sicurezza RLS e non cancella le tabelle esistenti. Non eseguire DROP TABLE o reset del database.
3. In Supabase → Edge Functions → `scan-receipt`, apri la scheda Code, sostituisci l'intero `index.ts` con quello in `supabase/functions/scan-receipt/index.ts` di questo ZIP, e premi Deploy/Deploy updates. Lascia invariati i Secrets del provider funzionante. La modifica del prompt serve a distinguere la valuta effettiva dalla valuta di casa e conservare marca e formato dei prodotti.
4. Estrai lo ZIP. Su GitHub apri il tuo repository, branch `main`. Dalla radice scegli **Add file → Upload files**. Trascina la cartella `public` estratta (non la cartella contenitore dello ZIP), e controlla che i percorsi siano `public/js/app.js`, `public/js/v2.js`, `public/js/i18n.js`, `public/css/styles.css`, `public/index.html`, `public/sw.js`, `public/manifest.webmanifest`. Conferma il commit. Se usi lo ZIP completo, non caricare sopra un config.js modificato dopo il backup; conserva la tua configurazione attuale. Lo ZIP di soli aggiornamenti esclude config.js. Carica anche `supabase` per mantenere il sorgente del database e della funzione su GitHub, ma la pubblicazione Cloudflare da sola non applica le modifiche a Supabase.
5. In Cloudflare → Workers & Pages → spesa-a-due → Deployments, verifica che il commit nuovo sia in Production e abbia esito positivo. Apri https://spesa-a-due.pages.dev. Su entrambi i telefoni chiudi e riapri la PWA; se appare la versione precedente, prova a ricaricare il sito e poi riaprire l'app. Il service worker v2 usa una nuova cache. Evitare di modificare scontrini esteri dalla vecchia versione.

## Funzioni
- Valuta contabile CHF fissa. Ogni scontrino conserva importo/righe originali, valuta, cambio, data e fonte. Per una valuta estera si richiede a Frankfurter v2 l'ultimo cambio di riferimento disponibile (CHF per unità di valuta), non la quotazione intraday della banca. La richiesta contiene solo la coppia valutaria, non i dati dello scontrino. Se la valuta è incerta si deve scegliere il codice ISO; se il cambio non è disponibile si può inserire manualmente. Il salvataggio è bloccato senza cambio valido. Per modificare uno scontrino già salvato, il cambio originale resta invariato salvo modifica esplicita. L'anteprima e il bilancio sono in CHF.
- La nuova scheda Lista spesa contiene il catalogo ricavato da tutti gli scontrini (anche precedenti), e una checklist condivisa per casa. Per ciascun prodotto il consiglio si basa sul prezzo unitario più recente per negozio; la data è mostrata. Puoi aprire lo storico o scegliere un altro negozio anche senza prezzo noto. Gli articoli spuntati non rientrano nel totale residuo.
- La corrispondenza avviene per nome normalizzato e unità, non tramite codici a barre. Correggere i nomi nello scontrino se lo stesso articolo è riconosciuto con nomi diversi, e distinguere formati/marche diverse. Gli sconti registrati separatamente non sono attribuiti al prezzo del singolo prodotto. Il confronto non include tragitti, disponibilità, offerte live o commissioni bancarie. I prezzi sono storico personale, non listini attuali.
- Dashboard: totale mensile delle righe, grafici pagato vs quota effettiva, distribuzione per categorie positive, storico mensile e budget originali. Nuovo stile verde petrolio, modalità scura, impostazioni dall'ingranaggio. Nuove schermate principalmente in italiano.

## Test dopo la pubblicazione
- Accedi con entrambi gli account: controlla saldo e scontrini esistenti.
- Inserisci uno scontrino manuale CHF, poi uno EUR con importo 10 e cambio manuale 0,95: anteprima 9,50 CHF, salva, riapri e controlla che l'originale resti 10 EUR e il bilancio 9,50 CHF.
- Scansiona uno scontrino EUR; verifica valuta riconosciuta, cambio e data. Prova anche una foto in CHF.
- Salva lo stesso prodotto in due negozi a prezzi diversi, con identico nome, formato e unità. Nella lista della spesa verifica lo storico, aggiungi il prodotto, cambia negozio manualmente, spuntalo e controlla l'altro telefono.
- Verifica i grafici con il mese giusto e confronta con le spese.

## Verifiche eseguite offline
`node --check` sui file JavaScript, test automatici `node tests/v2.test.cjs` per conversione, arrotondamenti, catalogo, preferenza negozio, grafici e valuta incerta. Non sono stati eseguiti la migrazione sul tuo database, il deploy della funzione, una scansione AI reale o chiamate FX reali. Il test browser è stato impedito dalla restrizione del browser di questo ambiente. Verificare sul sito dopo il deploy.

In caso di problemi, non resettare il database. Ripristina il precedente commit frontend se necessario e ricorda che la versione vecchia non conosce i metadati degli scontrini esteri. Conserva i dati aggiunti dalla migrazione.
