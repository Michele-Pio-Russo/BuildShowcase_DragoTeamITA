import Link from 'next/link';
import { APP_VERSION } from '@/lib/changelog';

export default function Footer() {
  return (
    <footer className="px-4 md:px-8 py-4 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
      <Link href="/changelog" className="hover:text-slate-300">
        Versione {APP_VERSION} · Novità
      </Link>
    </footer>
  );
}
