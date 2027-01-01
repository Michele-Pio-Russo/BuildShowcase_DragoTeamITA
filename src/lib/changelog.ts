// Unica sorgente di versione e changelog del sito: a ogni rilascio si aggiunge
// una voce in cima. La versione mostrata è quella della prima voce.

export interface Release {
  version: string;
  /** Data di pubblicazione, AAAA-MM-GG. */
  date: string;
  changes: string[];
}

export const CHANGELOG: Release[] = [
  {
    version: '1.14.6',
    date: '2027-01-02',
    changes: ['«Sulla wiki»: il collegamento all’arma funziona anche se il nome finisce con «Incarnon» o «Incarnoff».'],
  },
  {
    version: '1.14.5',
    date: '2027-01-01',
    changes: ['Su telefono la maniglia delle sezioni si ferma poco oltre metà schermo, così resta comoda da usare.'],
  },
  {
    version: '1.14.4',
    date: '2027-01-01',
    changes: ['Il filtro per autore delle build cerca in tutto l’archivio, non più solo tra le prime 60 caricate.'],
  },
  {
    version: '1.14.3',
    date: '2027-01-01',
    changes: ['Da qualche parte tra i profili del clan si nasconde una sorpresa.'],
  },
  {
    version: '1.14.2',
    date: '2027-01-01',
    changes: [
      'La maniglia delle sezioni segue la posizione nella pagina: trascinandola il testo scorre in modo continuo e le voci scivolano insieme a lei.',
    ],
  },
  {
    version: '1.14.1',
    date: '2027-01-01',
    changes: [
      'Su telefono e tablet il menu delle sezioni è una piccola maniglia sul bordo destro: toccala per vedere l’elenco o trascinala per scorrere tra le sezioni.',
    ],
  },
  {
    version: '1.14.0',
    date: '2027-01-01',
    changes: [
      'Build e loadout hanno un menu delle sezioni: a lato sugli schermi larghi, dal bordo destro sugli altri.',
      'Quando scegli la foto profilo la vedi in anteprima e la puoi spostare e ingrandire prima di salvarla.',
      'Toccando il nome di chi ha pubblicato o commentato si apre il suo profilo, con foto ingrandibile, build e loadout.',
    ],
  },
  {
    version: '1.13.1',
    date: '2027-01-01',
    changes: [
      'Su telefono i pulsanti in cima a una build vanno a capo invece di uscire dallo schermo.',
      'Su telefono ogni Archon Shard del modulo si compila su due righe più larghe.',
    ],
  },
  {
    version: '1.13.0',
    date: '2027-01-01',
    changes: [
      'Foto profilo: si aggiunge, si cambia e si toglie da Account; si vede nei commenti e accanto a chi ha pubblicato build e loadout.',
      'Ogni build ha la sezione «Sulla wiki», con i collegamenti a oggetto, mod, arcane, Focus School e Archon Shards.',
      'Gli admin possono eliminare i commenti di tutti direttamente da build e loadout.',
    ],
  },
  {
    version: '1.12.0',
    date: '2027-01-01',
    changes: ['La carta aperta di una mod segue il grado scelto: cambiano i valori, il costo e le stelle.'],
  },
  {
    version: '1.11.0',
    date: '2027-01-01',
    changes: [
      'Il compositore delle mod è disposto come nel gioco: carte chiuse che si aprono con un clic, polarità sopra ogni slot, grado con − e +.',
      'Capacità totale e usata, con polarità, aura, stile e reattore o catalizzatore, calcolate con le regole del gioco.',
      'Statistiche di Warframe e armi aggiornate mentre scegli le mod, visibili anche nella scheda della build.',
      'Le mod che ce l’hanno si possono mostrare nella variante di Follie (Atragraph).',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-31',
    changes: [
      'Le build si possono comporre con le singole mod: scegli la carta per ogni slot, il grado e la polarità.',
      'Una build può avere più configurazioni, ognuna con il suo nome.',
      'Gli screenshot si caricano come prima, anche insieme alle mod. Per il Railjack restano solo gli screenshot.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-31',
    changes: [
      'Le Focus School si scelgono con un clic nel form e si vedono con il loro simbolo nelle build e nei loadout, anche in quelli già pubblicati.',
    ],
  },
  {
    version: '1.8.1',
    date: '2026-12-31',
    changes: ['Nel form ogni arcana scelta si toglie con la ✕.'],
  },
  {
    version: '1.8.0',
    date: '2026-12-31',
    changes: [
      'Le arcane si vedono con immagine ed effetto al grado massimo nelle build e nei loadout, anche in quelli già pubblicati, se il nome è scritto per intero.',
      'Nel form le arcane si cercano per nome o per effetto; si può sempre scrivere a mano.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-31',
    changes: [
      'Le Archon Shards si vedono con la loro immagine nelle build, nei loadout e nel form (immagini dalla wiki ufficiale di Warframe).',
    ],
  },
  {
    version: '1.6.1',
    date: '2026-12-31',
    changes: [
      'Anche nell\'app le build Warframe si collegano alle build «Arma Exalted».',
      'Su Android serve installare il nuovo APK: quello precedente non riceve più gli aggiornamenti.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-31',
    changes: [
      'Una build Warframe può indicare una o più build «Arma Exalted»: la scheda le mostra con il collegamento.',
    ],
  },
  {
    version: '1.5.1',
    date: '2026-12-31',
    changes: [
      'Nell\'app, toccando l\'immagine principale di una build o di un loadout, si ingrandisce.',
      'Nell\'app, la scheda di una build mostra i loadout che la usano.',
      'Nell\'app, nuova pagina «Guida» nel Profilo.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-31',
    changes: [
      'Nella scheda di una build compaiono i loadout che la usano.',
      'Nuova pagina «Guida» per orientarsi nel sito.',
    ],
  },
  {
    version: '1.4.5',
    date: '2026-12-31',
    changes: ['Le immagini di build e loadout si ingrandiscono con un clic.'],
  },
  {
    version: '1.4.4',
    date: '2026-12-31',
    changes: [
      'Se salvando una build non si riescono a registrare tag o screenshot, ora compare un avviso e riprovando non si crea una copia.',
      'In modifica non si salva finché tag, screenshot, armi e veicoli non sono stati caricati, così non si cancellano.',
      'Duplica, preferiti, eliminazione dei commenti e gestione utenti avvisano quando l\'azione non riesce.',
      'Le date e lo storico nella scheda build sono in ora italiana.',
    ],
  },
  {
    version: '1.4.3',
    date: '2026-12-31',
    changes: [
      'Modificando una build Warframe le Archon Shards già scelte restano.',
      'Se il caricamento di un\'immagine non riesce, compare un avviso e la build o il loadout non perde quella che aveva.',
      'Duplicando una build si copiano anche Archon Shards e tag.',
      'La ricerca non si blocca più se scrivi virgole o parentesi.',
    ],
  },
  {
    version: '1.4.2',
    date: '2026-12-31',
    changes: ['Aggiornate le tecnologie su cui gira il sito, per sicurezza e stabilità.'],
  },
  {
    version: '1.4.1',
    date: '2026-12-31',
    changes: [
      'Le nuove password devono avere almeno 8 caratteri.',
      'Dopo il recupero della password si esce da tutti i dispositivi.',
      'Se un commento non viene inviato, il testo resta e compare un avviso.',
      'Miglioramenti di sicurezza e messaggi di errore più chiari.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-29',
    changes: [
      'Nei loadout si possono aggiungere Necramech, K-Drive e Railjack.',
      'Nella scelta di una build per un loadout ora compaiono anche quelle delle categorie con poche build.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-29',
    changes: [
      'Nuova pagina Account, da cui puoi eliminare il tuo account da solo.',
      'Le build e i loadout di chi elimina il proprio account restano, con autore «utente rimosso».',
      'I loadout non risultano più aggiornati quando qualcuno li salva tra i preferiti.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-29',
    changes: [
      'Schermata per gli admin con le segnalazioni dei commenti.',
      'Pagina Privacy.',
      'Numero di versione e pagina delle novità.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-29',
    changes: [
      'Recupero della password con un codice inviato via email.',
      'Il filtro per autore si aggiorna mentre scrivi.',
      'Corretti il conteggio delle build recenti e i link "Vedi tutte" della dashboard.',
      'In "Attività recente" i commenti ai loadout mostrano titolo e link corretti.',
    ],
  },
];

export const APP_VERSION = CHANGELOG[0].version;
