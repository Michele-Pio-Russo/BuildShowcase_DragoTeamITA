import Link from 'next/link';
import clsx from 'clsx';
import Avatar from '@/components/ui/Avatar';
import { authorName } from '@/lib/author';

/** Foto e nome di chi ha scritto qualcosa, con il collegamento al suo profilo. */
export default function AuthorLink({
  authorId,
  profile,
  avatarClassName = 'w-6 h-6 text-xs',
  className,
}: {
  authorId: string | null;
  profile?: { username: string; avatar_url: string | null } | null;
  avatarClassName?: string;
  className?: string;
}) {
  const content = (
    <>
      {profile && <Avatar profile={profile} className={avatarClassName} />}
      <span className="min-w-0 break-words">{authorName(authorId, profile)}</span>
    </>
  );
  const classes = clsx('inline-flex items-center gap-2 min-w-0', className);

  // account eliminato o profilo non leggibile: non c'è nessuna pagina da aprire
  if (!authorId || !profile) return <span className={classes}>{content}</span>;

  return (
    <Link href={`/utenti/${authorId}`} className={clsx(classes, 'hover:text-accent-300')}>
      {content}
    </Link>
  );
}
