import { useEffect, useRef } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import clsx from "clsx";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import type { Notice } from "../utils/types";

interface ToastViewportProps {
  notice: Notice | null;
  onDismiss: () => void;
}

export const ToastViewport = ({ notice, onDismiss }: ToastViewportProps) => {
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      dismissRef.current();
    }, 3000);
    return () => window.clearTimeout(timeout);
  }, [notice?.tone, notice?.message]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.tone + notice.message}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto fixed bottom-24 right-4 z-[80] w-[min(340px,calc(100vw-2rem))]"
            role={notice.tone === "error" ? "alert" : "status"}
            aria-atomic="true"
          >
            <div
              className={clsx(
                "flex items-start gap-2 rounded-lg border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 py-2.5 shadow-lg",
                notice.tone === "error"
                  ? "text-[var(--cs-error)]"
                  : "text-[var(--cs-text)]",
              )}
            >
              {notice.tone === "error" ? (
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
              ) : (
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--cs-primary-bright)]"
                />
              )}
              <span className="max-h-28 flex-1 overflow-auto text-xs leading-5">
                {notice.message}
              </span>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="rounded p-1 text-[var(--cs-text-muted)] hover:bg-[var(--cs-elevated)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cs-primary)]"
              >
                <X size={13} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
