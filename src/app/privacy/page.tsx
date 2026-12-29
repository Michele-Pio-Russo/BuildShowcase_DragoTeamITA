import Link from 'next/link';

export const metadata = { title: 'Privacy — Archivio del Clan' };

// BOZZA: i punti <Confirm> vanno completati prima della pubblicazione.
// Se cambiano i dati raccolti o i servizi usati, aggiornare questa pagina.
function Confirm({ children }: { children: React.ReactNode }) {
  return <mark className="bg-gold-500/20 text-gold-400 rounded px-1">[Da confermare: {children}]</mark>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-medium text-slate-100">{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-6 text-sm text-slate-300 leading-relaxed">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100 mb-1">Privacy</h1>
        <p className="text-slate-500">
          Come l&apos;Archivio del Clan tratta i tuoi dati. In vigore dal 7 agosto 2026.
        </p>
      </div>

      <Section title="Chi gestisce i dati">
        <p>
          L&apos;archivio è un progetto privato del clan Drago Team ITA. Il titolare del trattamento è
          Michele Pio Rosso. Per contattarlo:{' '}
          <a href="mailto:dragoteamita@gmail.com" className="text-accent-400 hover:text-accent-300">
            dragoteamita@gmail.com
          </a>.
        </p>
      </Section>

      <Section title="Quali dati raccogliamo">
        <ul className="list-disc pl-5 space-y-1">
          <li>Alla registrazione: email, password e nome utente. La password è salvata solo in forma cifrata (hash).</li>
          <li>Il ruolo nel clan, lo stato della richiesta di accesso e la data di registrazione.</li>
          <li>Quello che pubblichi: build, loadout, commenti, immagini e link.</li>
          <li>Preferiti, segnalazioni di commenti e storico delle modifiche alle build.</li>
          <li>Per le build si conta il numero di visite, senza registrare chi le ha fatte.</li>
          <li>
            Se attivi le notifiche nell&apos;app o nella sua versione web: un identificativo del
            dispositivo o del browser, usato solo per inviarle.
          </li>
        </ul>
      </Section>

      <Section title="A cosa servono">
        <p>
          Solo a far funzionare l&apos;archivio: accesso, approvazione dei membri, pubblicazione dei
          contenuti, moderazione, recupero della password e notifiche. Non c&apos;è pubblicità, non ci
          sono strumenti di analisi del traffico e non vendiamo i dati. La base giuridica è
          l&apos;esecuzione del servizio che chiedi registrandoti.
        </p>
      </Section>

      <Section title="Chi può vederli">
        <ul className="list-disc pl-5 space-y-1">
          <li>Il tuo nome utente compare accanto a build, loadout e commenti che pubblichi.</li>
          <li>La tua email non è mostrata agli altri membri nel sito.</li>
          <li>Gli admin vedono gli account, le richieste di accesso e le segnalazioni.</li>
          <li>Chi amministra il database può accedere a tutti i dati, email compresa.</li>
          <li>
            Le immagini caricate hanno un indirizzo pubblico: chi conosce il link può aprirle anche
            senza account. Non caricare immagini con informazioni personali.
          </li>
          <li>
            Le immagini inserite con un link esterno vengono scaricate dal sito che le ospita, che
            riceve così il tuo indirizzo IP.
          </li>
        </ul>
      </Section>

      <Section title="Servizi che usiamo">
        <ul className="list-disc pl-5 space-y-1">
          <li>
            Supabase: database, accesso e immagini. <Confirm>regione in cui si trova il progetto</Confirm>
          </li>
          <li>Vercel: pubblicazione del sito. Come ogni hosting registra dati tecnici come l&apos;indirizzo IP.</li>
          <li>
            Invio delle email di recupero password:{' '}
            <Confirm>servizio email (SMTP) configurato in Supabase</Confirm>
          </li>
          <li>Per le notifiche: Cloudflare, Expo e il servizio di notifiche del tuo telefono o browser.</li>
        </ul>
        <p>
          Alcuni di questi fornitori possono trattare dati fuori dall&apos;Unione Europea. Nelle loro
          informative dichiarano le garanzie che usano: le Clausole Contrattuali Standard della
          Commissione europea e, per Vercel, Cloudflare ed Expo, anche il Data Privacy Framework
          UE-USA.
        </p>
      </Section>

      <Section title="Cookie">
        <p>
          Il sito usa solo i cookie tecnici necessari a tenerti connesso. Non usa cookie di
          profilazione né di terze parti a scopo pubblicitario.
        </p>
      </Section>

      <Section title="Per quanto tempo">
        <p>
          I dati restano finché l&apos;account esiste. Un account rimosso non può più accedere, ma i
          suoi dati non vengono cancellati automaticamente; anche le immagini di build eliminate
          possono restare in archivio. Se chiedi la cancellazione, la eseguiamo entro 30 giorni.
        </p>
      </Section>

      <Section title="I tuoi diritti">
        <p>
          Puoi chiedere di vedere, correggere, ricevere o cancellare i tuoi dati, e opporti al loro
          uso. Dal sito non si può eliminare il proprio account da soli: scrivi a{' '}
          <a href="mailto:dragoteamita@gmail.com" className="text-accent-400 hover:text-accent-300">
            dragoteamita@gmail.com
          </a>.
          Rispondiamo entro un mese. Quando un account viene cancellato, le sue build restano
          nell&apos;archivio con il nome sostituito da «utente rimosso» e i suoi commenti vengono
          eliminati. Puoi anche presentare reclamo al Garante per la protezione dei dati personali.
        </p>
      </Section>

      <Section title="Età">
        <p>
          L&apos;iscrizione è riservata a chi ha compiuto 18 anni.
        </p>
      </Section>

      <p>
        <Link href="/" className="text-accent-400 hover:text-accent-300">
          Torna al sito
        </Link>
      </p>
    </main>
  );
}
