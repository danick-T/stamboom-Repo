import type { SVGProps } from "react";

/** 18px line icons for the main navigation (same stroke style as docs/style6.png). */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 18, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...rest}
    >
      {children}
    </svg>
  );
}

/** A round tree crown on a trunk: "My tree". */
export const TreeIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 21v-7" />
    <path d="M12 14a6 6 0 0 0 5.6-8.2A5 5 0 0 0 8 4.5 5.5 5.5 0 0 0 6.5 14H12Z" />
    <path d="m12 17 3-2.5" />
  </Base>
);

/** Two people: "Family members". */
export const UsersIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
    <path d="M18.5 14.4A6.5 6.5 0 0 1 21.5 20" />
  </Base>
);

/** A heart: "Friends". */
export const HeartIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 20s-7.5-4.6-9-9.4C2 7.2 4.2 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3 0 5.2 2.7 4.2 6.1-1.5 4.8-9 9.4-9 9.4Z" />
  </Base>
);

/** Three connected dots: "Shared trees". */
export const ShareIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
  </Base>
);

/** A shield: "Admin". */
export const ShieldIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z" />
    <path d="m9 12 2 2 4-4" />
  </Base>
);

/** A magnifier, for search fields. */
export const SearchIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </Base>
);
