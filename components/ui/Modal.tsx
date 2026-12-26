"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

/** A window over the page. Closes with Escape or the ✕. */
export function Modal({ title, onClose, closeLabel, children }: { title: string; onClose: () => void; closeLabel: string; children: ReactNode }) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const field = box.current?.querySelector<HTMLElement>('input:not([type="checkbox"]):not([type="file"]):not(:disabled), textarea, select');
    (field ?? box.current?.querySelector<HTMLElement>("button:not([data-close])"))?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest/45 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-start gap-3">
          <h2 id={titleId} className="flex-1 font-display text-2xl leading-tight">
            {title}
          </h2>
          <button type="button" data-close onClick={onClose} aria-label={closeLabel} className="-mr-1 -mt-1 rounded-full p-2 text-muted hover:bg-paper hover:text-ink">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A row of buttons where one can be chosen. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | undefined;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              value === v ? "border-forest bg-forest text-cream" : "border-line bg-white hover:bg-paper"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
