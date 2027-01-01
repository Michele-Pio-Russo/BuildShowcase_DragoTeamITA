/** Etichetta piccola con il valore sotto (proprietà di build e loadout). */
export default function Prop({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-slate-200 break-words">{value}</p>
    </div>
  );
}
