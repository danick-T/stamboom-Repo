/**
 * Small signs shared by every view: a heart between partners (broken for an
 * ex) and a white dove for someone who has passed away. Each one is an <svg>,
 * so it works in HTML and, with x/y, inside another <svg>.
 */

const HEART =
  "M12 20.5C12 20.5 3 15 3 9.2C3 6.3 5.2 4.5 7.6 4.5C9.5 4.5 11 5.6 12 7.2C13 5.6 14.5 4.5 16.4 4.5C18.8 4.5 21 6.3 21 9.2C21 15 12 20.5 12 20.5Z";
// The two halves of a broken heart, with a zigzag crack.
const HALF_LEFT =
  "M11.4 7.1C10.4 5.5 9.2 4.5 7.6 4.5C5.2 4.5 3 6.3 3 9.2C3 14.3 9.8 19.1 11.2 20.1L10.3 15.6L12 12.6L10.4 9.7Z";
const HALF_RIGHT =
  "M12.9 7.3C14 5.6 15 4.5 16.4 4.5C18.8 4.5 21 6.3 21 9.2C21 14.4 14 19.2 12.7 20.1L13.3 15.6L11.6 12.6L13.3 9.8Z";

export const HEART_COLOR = "#e2506a";
export const BROKEN_COLOR = "#9a7380";

type Place = { x?: number; y?: number };

/** A heart; `broken` for an ex. Centred on x/y when those are given. */
export function Heart({ broken = false, size = 18, label, x, y }: { broken?: boolean; size?: number; label?: string } & Place) {
  const placed = x !== undefined && y !== undefined ? { x: x - size / 2, y: y - size / 2 } : {};
  return (
    <svg
      {...placed}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      overflow="visible"
    >
      {label && <title>{label}</title>}
      {broken ? (
        <g fill={BROKEN_COLOR} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round">
          <path d={HALF_LEFT} transform="rotate(-9 11 20)" />
          <path d={HALF_RIGHT} transform="rotate(9 13 20)" />
        </g>
      ) : (
        <path d={HEART} fill={HEART_COLOR} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      )}
    </svg>
  );
}

const DOVE =
  "M3.2 13.2C5.8 13.4 7.6 12.4 9 10.6C10.4 8.7 11.4 5.9 14.2 4.6C13.8 6 13.9 7.3 14.6 8.4L18.3 7.2L17 9.6C18.8 10.2 20.3 11.4 21.2 13C18.8 12.8 17 13.3 15.7 14.5C14 16.2 11.4 17.5 8.4 17.2L5.4 20L6 16.7C4.6 16 3.6 14.8 3.2 13.2Z";

/** A white dove. */
export function Dove({ size = 16, label, x, y }: { size?: number; label?: string } & Place) {
  const placed = x !== undefined && y !== undefined ? { x: x - size / 2, y: y - size / 2 } : {};
  return (
    <svg {...placed} width={size} height={size} viewBox="0 0 24 24" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {label && <title>{label}</title>}
      <path d={DOVE} fill="#fff" stroke="#55657a" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M10.6 13.4C12.2 13.2 13.6 12.2 14.6 10.6" fill="none" stroke="#55657a" strokeWidth="1" strokeLinecap="round" />
      <circle cx="16.7" cy="9.9" r="0.75" fill="#55657a" />
    </svg>
  );
}

/** The dove in a small round badge, for the corner of a photo (like the account dot). */
export function DoveBadge({ label, size = 20, className = "" }: { label: string; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      style={{ width: size, height: size }}
      className={`absolute flex items-center justify-center rounded-full border-2 border-white bg-[#dfe7f1] shadow-sm ${className}`}
    >
      <Dove size={size * 0.9} />
    </span>
  );
}

/** A softer photo for someone who has passed away. */
export const DECEASED_FILTER = "grayscale(0.45) saturate(0.8)";
