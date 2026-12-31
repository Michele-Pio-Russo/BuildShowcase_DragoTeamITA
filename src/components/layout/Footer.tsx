import Link from 'next/link';
import { APP_VERSION } from '@/lib/changelog';

export default function Footer({ isAdmin }: { isAdmin: boolean }) {
  return (
    <footer className="px-4 md:px-8 py-4 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
      <Link href="/guida" className="hover:text-slate-300">
        Guida
      </Link>
      <Link href="/changelog" className="hover:text-slate-300">
        Versione {APP_VERSION} · Novità
      </Link>
      <Link href="/privacy" className="hover:text-slate-300">
        Privacy
      </Link>
      <Link href="/account" className="hover:text-slate-300">
        Account
      </Link>
      {/* su mobile la barra laterale non c'è */}
      {isAdmin && (
        <>
          <Link href="/admin/utenti" className="md:hidden hover:text-slate-300">
            Utenti
          </Link>
          <Link href="/admin/segnalazioni" className="md:hidden hover:text-slate-300">
            Segnalazioni
          </Link>
        </>
      )}
    </footer>
  );
}
