/** Etichetta piccola con il valore sotto (proprietà di build e loadout). */
export default function Prop({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="flex items-center gap-2 text-slate-200">
        {icon}
        <span className="min-w-0 break-words">{value}</span>
      </p>
    </div>
  );
}
