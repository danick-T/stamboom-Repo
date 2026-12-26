import { APP_NAME, BRAND } from "@/lib/brand";

// The four leaf circles of one half of the tree; the other half is the mirror image.
const HALF = [
  [180, 140, 86],
  [116, 236, 78],
  [184, 286, 66],
  [200, 215, 60],
] as const;
const BODY =
  "M256 298C226 298 208 318 210 346C213 388 226 440 164 468C156 472 158 482 167 482C200 482 230 474 256 456C282 474 312 482 345 482C354 482 356 472 348 468C286 440 299 388 302 346C304 318 286 298 256 298Z";

/**
 * The official logo (same drawing as app/icon.svg), without masks or ids,
 * so it can appear several times on one page.
 */
export function Logo({ size = 40, className = "", title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="512" height="512" rx="96" fill={BRAND.forest} />
      <g transform="translate(0 -12)">
        <g fill={BRAND.leafLight}>
          {HALF.map(([cx, cy, r]) => (
            <circle key={`l${cx}${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <g fill={BRAND.leaf} transform="translate(512 0) scale(-1 1)">
          {HALF.map(([cx, cy, r]) => (
            <circle key={`r${cx}${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        {/* The gap between the two halves and around the person */}
        <rect x="244" y="0" width="24" height="420" fill={BRAND.forest} />
        <g fill={BRAND.forest} stroke={BRAND.forest} strokeWidth="52" strokeLinejoin="round">
          <circle cx="256" cy="236" r="52" />
          <path d={BODY} />
        </g>
        <g fill={BRAND.peach}>
          <circle cx="256" cy="236" r="52" />
          <path d={BODY} />
        </g>
      </g>
    </svg>
  );
}

/** Logo with the app name next to it. */
export function Wordmark({ size = 36, tone = "dark", sub }: { size?: number; tone?: "dark" | "light"; sub?: React.ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Logo size={size} />
      <span className="min-w-0">
        <span
          className={`block truncate font-display font-semibold leading-tight tracking-tight ${size <= 32 ? "text-lg" : "text-xl sm:text-2xl"} ${tone === "dark" ? "text-cream" : "text-forest"}`}
        >
          {APP_NAME}
        </span>
        {sub && <span className={`block truncate text-xs ${tone === "dark" ? "text-leaf-light" : "text-muted"}`}>{sub}</span>}
      </span>
    </span>
  );
}
