import Link from 'next/link';
import { canEdit, isAdmin } from '@/lib/roles';
import { getSession } from '@/lib/supabase/session';

export const metadata = { title: 'Guida — Archivio del Clan' };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="text-lg font-medium text-slate-100 mb-2">{title}</h2>
      <ul className="list-disc pl-5 space-y-1 text-sm text-slate-300">{children}</ul>
    </section>
  );
}

const Go = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="text-accent-400 hover:text-accent-300">
    {children}
  </Link>
);

export default async function GuidaPage() {
  const { role } = await getSession();

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8 space-y-4">
      <h1 className="text-2xl font-semibold text-slate-100">Guida al sito</h1>

      <Section title="Dove trovare le cose">
        <li>
          <Go href="/dashboard">Dashboard</Go>: build recenti, più popolari e ultimi commenti.
        </li>
        <li>
          <Go href="/build">Tutte le build</Go>: puoi cercare per titolo o oggetto, filtrare per
          categoria, autore e tag, cambiare ordine e vista.
        </li>
        <li>
          <Go href="/loadout">Loadout completi</Go>: Warframe, armi, companion e veicoli insieme.
        </li>
        <li>
          <Go href="/preferiti">Preferiti</Go>: le build e i loadout che hai salvato.
        </li>
        <li>Su computer le categorie sono nel menu a sinistra; su telefono usa il filtro in Build.</li>
      </Section>

      <Section title="Dentro una build o un loadout">
        <li>Tocca un&apos;immagine per ingrandirla.</li>
        <li>Con «Salva» la aggiungi ai preferiti.</li>
        <li>«Sulla wiki» raccoglie i collegamenti a oggetto, mod, arcane e al resto della build.</li>
        <li>In fondo puoi lasciare un commento ed eliminare i tuoi.</li>
        <li>Nella build trovi i loadout che la usano; nel loadout apri le singole build.</li>
        <li>Nelle build Warframe trovi anche le build dell&apos;arma Exalted, se collegate.</li>
      </Section>

      {canEdit(role) && (
        <Section title="Pubblicare (editor e admin)">
          <li>
            <Go href="/build/nuova">Nuova build</Go>: scegli il tipo e segui i quattro passi.
          </li>
          <li>
            <Go href="/loadout/nuovo">Nuovo loadout</Go>: serve una build Warframe già pubblicata.
          </li>
          <li>
            Al passo «Mod &amp; Forma» componi la build con le singole mod o carichi gli screenshot;
            puoi salvare più configurazioni. Tocca una mod per aprirla: lì trovi grado, nota e, se c&apos;è,
            la variante di Follie. Capacità e statistiche si aggiornano da sole.
          </li>
          <li>
            In una build Warframe, al passo «Mod &amp; Forma», puoi collegare una o più build «Arma
            Exalted» già pubblicate.
          </li>
          <li>«Salva bozza» la tiene fuori dagli elenchi; «Pubblica» la mostra a tutti.</li>
          <li>Nella scheda trovi «Modifica», «Duplica» (solo build) ed «Elimina».</li>
          {!isAdmin(role) && <li>Puoi eliminare solo quello che hai pubblicato tu.</li>}
        </Section>
      )}

      {isAdmin(role) && (
        <Section title="Amministrazione">
          <li>
            <Go href="/admin/utenti">Utenti</Go>: approvi o rifiuti le richieste, assegni i ruoli e togli le
            foto profilo non adatte.
          </li>
          <li>
            <Go href="/admin/segnalazioni">Segnalazioni</Go>: i commenti segnalati dall&apos;app.
          </li>
          <li>Puoi eliminare i commenti di tutti, direttamente da build e loadout.</li>
        </Section>
      )}

      <Section title="Il tuo account">
        <li>
          Da <Go href="/account">Account</Go> puoi mettere la foto profilo ed eliminare il tuo account.
        </li>
        <li>
          Le novità di ogni versione sono in <Go href="/changelog">Novità</Go>.
        </li>
      </Section>
    </div>
  );
}
