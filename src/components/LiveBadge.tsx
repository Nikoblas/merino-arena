export function LiveBadge({ label = "EN VIVO" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 bg-live px-2.5 py-1 text-[11px] font-semibold tracking-[0.18em] text-white">
      <span className="live-pulse h-1.5 w-1.5 rounded-[1px] bg-white" />
      {label}
    </span>
  );
}
