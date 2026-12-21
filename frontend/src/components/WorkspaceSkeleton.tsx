export function WorkspaceSkeleton() {
  return <div role="status" aria-label="Loading workspace" className="min-h-[24rem] space-y-4 bg-[var(--cs-bg)] p-5 text-[var(--cs-text-muted)]">
    <div className="h-10 w-1/3 rounded bg-[var(--cs-surface)]" />
    <div className="grid min-h-[18rem] grid-cols-3 gap-4 motion-safe:animate-pulse">
      <div className="col-span-2 rounded-xl bg-[var(--cs-surface)]" /><div className="rounded-xl bg-[var(--cs-surface)]" />
    </div><span>Loading workspace…</span>
  </div>;
}
