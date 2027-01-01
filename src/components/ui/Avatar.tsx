import clsx from 'clsx';

/** Foto profilo, o l'iniziale del nome se non c'è. Il nome è sempre scritto accanto, quindi è decorativa. */
export default function Avatar({
  profile,
  className = 'w-8 h-8 text-sm',
}: {
  profile?: { username: string; avatar_url: string | null } | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-base-600 bg-base-800 font-semibold text-accent-300',
        className
      )}
    >
      {profile?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatar_url} alt="" loading="lazy" className="w-full h-full object-contain" />
      ) : (
        (profile?.username ?? '?').charAt(0).toUpperCase()
      )}
    </span>
  );
}
