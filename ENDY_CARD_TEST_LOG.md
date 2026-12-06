# ENDY Card Protocol 1.0 — Registro di collaudo

Data di apertura: 6 dicembre 2026
Stato: sperimentale — nessun test sul software reale ancora eseguito.

## Decisioni di base

- Un solo formato Card, con sezioni fisse e campi sempre presenti; i contenuti possono essere vuoti.
- Estensioni future additive; preservare sezioni sconosciute durante il salvataggio.
- Vision: modalità di output ENDY Card dedicata, distinta dai profili generativi.
- Vision separa la descrizione per categorie, mantenendo intere le frasi naturali.
- Il destinatario importa il linguaggio naturale integralmente nel Custom pertinente; non esegue matching parziale automatico.
- Il matching di sequenze di tag esplicite è sperimentale; usare la libreria corrente e preservare i dettagli non riconosciuti.
- Testo ambiguo: conservazione integrale in Custom. Nessuna riscrittura automatica in apertura.
- Uno Studio modifica soltanto i propri campi. Un'aggiunta in campo vuoto è diretta; la sostituzione di contenuti richiede un avviso. Lo svuotamento è un'azione esplicita, non un effetto collaterale dell'importazione.
- Idea decide presenza, quantità e disposizione dei soggetti; Character ne definisce l'aspetto; Image ha autorità globale e assembla il prompt.
- Gli editor non comunicano direttamente tra loro. Vision può inviare agli editor e a Image; gli editor inviano a Image.

## Decisioni ancora aperte

- Granularità definitiva dei campi, in particolare abbigliamento e caratteristiche fisiche.
- Modalità tecnica per distinguere tag e linguaggio naturale per singolo campo, anche in Card con contributi misti. Ipotesi da collaudare: indicatore di formato per campo; nessun tentativo di riconoscimento su un campo ambiguo.
- Rappresentazione tecnica di soggetti multipli e associazione degli slot.
- Fedeltà della conversione finale verso la sintassi generativa.

## Piano di test

| ID | Input / operazione | Risultato atteso | Esito |
|---|---|---|---|
| C01 | Foto di una persona con capelli e vestito ricchi di dettagli; Vision → ENDY Card → Character | Descrizioni separate per categoria; Custom conserva ogni stringa intera | Da eseguire |
| C02 | Hair: `Bright fair hair, with darker roots and finely layered strands loosely gathered into a low ponytail.` | Nessun matching automatico parziale; conservazione letterale | Da eseguire |
| C03 | Outfit: `An ivory silk blouse with embroidered cuffs, a gold belt and a dark skirt.` | Materiali, colori e dettagli rimangono associati ai capi corretti | Da eseguire |
| C04 | `blonde hair, low ponytail, asymmetrical sidelocks` dichiarato come sequenza di tag | Matching con la libreria corrente; elementi non riconosciuti conservati | Da eseguire |
| C05 | Importare C04 dopo aver rinominato o rimosso un tag in una copia di prova della libreria | Match per sinonimo se disponibile, altrimenti Custom; nessuna perdita del testo | Da eseguire |
| C06 | Campo con testo misto o formato non identificabile | Custom integrale, nessuna interpretazione automatica | Da eseguire |
| C07 | Foto di paesaggio senza soggetti | Vision non inventa personaggi; Idea può definire zero soggetti | Da eseguire |
| C08 | Foto di due soggetti con caratteristiche e abiti distinti | Nessuno scambio di attributi tra soggetti; assegnazione esplicita in Image | Da eseguire |
| C09 | Card completa, modifica del solo Outfit in Character | Tutti gli altri campi, incluse eventuali estensioni sconosciute, rimangono intatti | Da eseguire |
| C10 | Import in campo vuoto, poi in campo occupato | Aggiunta diretta nel primo caso; avviso prima della sostituzione nel secondo | Da eseguire |
| C11 | Cinque cicli di apertura e salvataggio senza modifiche | Nessuna perdita o riscrittura delle stringhe originali | Da eseguire |
| C12 | Generazione da stessa Card verso profili Booru e linguaggio naturale | Conservazione dei dettagli e delle relazioni; verificare separatamente prompt e resa delle immagini | Da eseguire |

## Registro anomalie

Compilare una riga soltanto quando si osserva un problema reale. Conservare l'input riproducibile, le versioni degli strumenti e l'output effettivo. Dopo la correzione, rieseguire lo stesso test.

| ID test | Versioni | Input / output effettivo | Anomalia | Decisione / correzione | Retest |
|---|---|---|---|---|---|
| — | — | — | Nessuna anomalia osservata: test non ancora eseguiti | — | — |

## Criterio di accettazione iniziale

La prima prova è superata se Vision separa correttamente le categorie, Character importa il testo naturale senza modificarlo, e il successivo salvataggio non altera gli altri campi. La validità delle conversioni generative e il matching dei tag saranno verificati in prove successive. Nessun risultato ipotetico vale come collaudo del software reale.

## 6 dicembre 2026 — Card Lab 0.1, preparazione tecnica

Branch isolato: `endy-vision-card-experimental`. La versione pubblicata e il bridge originale non sono stati modificati. Modalità classica preservata nel branch, con modalità Card aggiuntiva. Contratto sperimentale e mappa Custom in CARD_LAB.md.

Verifiche sintetiche effettivamente eseguite sulle funzioni del normalizzatore prima del commit: 10/10. Non è stato chiamato il modello visivo né eseguito il browser Perchance/Character. I test C01–C12 restano da eseguire.

| Verifica sintetica | Esito |
|---|---|
| C02, stringa Hair di riferimento | Identica dopo normalizzazione |
| C03, stringa Outfit di riferimento | Identica dopo normalizzazione |
| C07, array vuoto in input | Nessun soggetto aggiunto |
| C08, due soggetti con capelli distinti | Stringhe associate agli ID originali |
| ID duplicato | Rifiutato |
| JSON troncato | Rifiutato |
| Campo obbligatorio mancante | Rifiutato |
| JSON completo in blocco Markdown | Accettato senza modificare la stringa |
| Estensione sconosciuta in Card valida | Preservata dalla validazione |
| Stringa oltre 1000 caratteri | Rifiutata, nessun troncamento |

Riproduzione predisposta in `tests/card-protocol.test.cjs`. Il limite provvisorio di 1000 caratteri è legato al limite attuale dei Custom di Character Studio. Validità semantica, prestazioni e affidabilità del modello sono ancora da misurare.

**Blocco di integrazione osservato nei sorgenti:** Character Studio 0.3.2 accetta esclusivamente preset schemaVersion 0.1.0/0.2.0. Serve un ricevitore sperimentale 1.0; nessun import reale tentato e nessuna modifica al repository Character. Non classificare come anomalia osservata in esecuzione. Il registro originale del progetto rimane invariato; questa è la copia di lavoro del branch.
