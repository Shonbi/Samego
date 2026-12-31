export function Stars({
  value,
  size = "text-lg",
}: {
  value: number;
  size?: string;
}) {
  const pct = Math.max(0, Math.min(5, value)) * 20;
  return (
    <span
      className={`relative inline-block leading-none tracking-wider ${size}`}
      aria-label={`${value.toFixed(1)} จาก 5`}
    >
      <span className="text-white/20">★★★★★</span>
      <span
        className="absolute left-0 top-0 overflow-hidden whitespace-nowrap text-red-500"
        style={{ width: `${pct}%` }}
      >
        ★★★★★
      </span>
    </span>
  );
}
