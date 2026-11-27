export function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max ? (value / max) * 100 : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
