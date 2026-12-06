import { CodeSightLogo } from "./CodeSightLogo";
import { LoadingSpinner } from "./LoadingSpinner";

interface AppStatusScreenProps {
  eyebrow: string;
  title: string;
  description: string;
  showSpinner?: boolean;
}

export const AppStatusScreen = ({
  eyebrow,
  title,
  description,
  showSpinner = false,
}: AppStatusScreenProps) => (
  <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--cs-bg)] px-6 py-10 text-[var(--cs-text)]">
    <div className="absolute inset-0 bg-[var(--cs-primary-soft)]" />
    <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,rgba(32,32,32,0.55)_1px,transparent_1px),linear-gradient(to_bottom,rgba(32,32,32,0.55)_1px,transparent_1px)] [background-size:72px_72px]" />
    <div
      className="cs-status-card relative z-10 w-full max-w-xl rounded-[32px] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
    >
      <CodeSightLogo compact />
      <div className="mt-8 text-xs uppercase tracking-[0.24em] text-[var(--cs-text-subtle)]">
        {eyebrow}
      </div>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.04em] text-[var(--cs-text)]">
        {title}
      </h1>
      <p className="mt-4 text-sm leading-7 text-[var(--cs-text-muted)]">{description}</p>
      {showSpinner ? (
        <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-[var(--cs-border)] bg-[var(--cs-elevated)] px-4 py-2.5 text-sm text-[var(--cs-text)] shadow-[0_0_26px_rgba(0,255,65,0.08)]">
          <LoadingSpinner />
          <span>Checking your AlgoLoom session</span>
        </div>
      ) : null}
    </div>
  </main>
);
