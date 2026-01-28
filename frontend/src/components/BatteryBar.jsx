export default function BatteryBar({ value }) {
  const pct = Math.max(0, Math.min(100, Number(value ?? 0)));
  const getColor = () => {
    if (pct >= 75) return "bg-emerald-500";
    if (pct >= 50) return "bg-blue-500";
    if (pct >= 25) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="w-32">
      <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all ${getColor()}`}
          style={{ width: `${pct}%` }}
          title={`${pct}%`}
        />
      </div>
      <div className="text-xs text-gray-600 font-medium mt-1.5">{pct}%</div>
    </div>
  );
}
