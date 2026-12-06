import type { Product } from "../lib/types";

interface ProductArtProps {
  glyph: Product["glyph"];
  hue: number;
  label: string;
}

function Shape({ glyph }: { glyph: Product["glyph"] }) {
  switch (glyph) {
    case "kettle":
      return (
        <>
          <path d="M70 120h60l-6-50H76z" />
          <rect x="84" y="58" width="32" height="10" rx="4" />
          <path d="M130 80c18 0 18 30 0 30" fill="none" strokeWidth="7" stroke="currentColor" />
        </>
      );
    case "lamp":
      return (
        <>
          <path d="M72 70h56l-12-30H84z" />
          <rect x="97" y="70" width="6" height="44" />
          <rect x="78" y="112" width="44" height="8" rx="4" />
        </>
      );
    case "buds":
      return (
        <>
          <rect x="62" y="70" width="76" height="50" rx="22" />
          <circle cx="86" cy="62" r="12" />
          <circle cx="114" cy="62" r="12" />
        </>
      );
    case "bottle":
      return (
        <>
          <rect x="84" y="50" width="32" height="70" rx="12" />
          <rect x="90" y="38" width="20" height="14" rx="4" />
        </>
      );
    case "blender":
      return (
        <>
          <path d="M80 40h40l-6 54H86z" />
          <rect x="76" y="94" width="48" height="26" rx="6" />
        </>
      );
    case "throw":
      return (
        <>
          <rect x="58" y="62" width="84" height="58" rx="10" />
          <path d="M58 82h84M58 100h84" stroke="currentColor" strokeOpacity=".35" strokeWidth="4" />
        </>
      );
    case "charger":
      return (
        <>
          <circle cx="100" cy="92" r="30" />
          <path d="M96 76l-8 18h12l-4 16 14-22h-12l4-12z" fill="#fff" fillOpacity=".85" />
        </>
      );
    case "mat":
    default:
      return (
        <>
          <rect x="54" y="96" width="92" height="20" rx="10" />
          <circle cx="132" cy="80" r="14" />
        </>
      );
  }
}

export default function ProductArt({ glyph, hue, label }: ProductArtProps) {
  const id = `pa-${glyph}-${hue}`;
  return (
    <svg viewBox="0 0 200 150" role="img" aria-label={label} className="art">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 70% 93%)`} />
          <stop offset="1" stopColor={`hsl(${hue} 50% 80%)`} />
        </linearGradient>
      </defs>
      <rect width="200" height="150" fill={`url(#${id})`} />
      <ellipse cx="100" cy="126" rx="56" ry="7" fill={`hsl(${hue} 40% 30%)`} fillOpacity=".18" />
      <g fill={`hsl(${hue} 45% 30%)`} color={`hsl(${hue} 45% 30%)`}>
        <Shape glyph={glyph} />
      </g>
    </svg>
  );
}