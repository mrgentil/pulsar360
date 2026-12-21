import { CHANNELS } from "@/lib/labels";
import type { ChannelType } from "@/types/brand";
import { cn } from "@/lib/utils";

export type DialPost = {
  id: string;
  channel: ChannelType;
  /** Heure décimale : 18.5 = 18 h 30 */
  hour: number;
  state: "published" | "scheduled" | "review";
};

const CENTER = 360;
const RADII = [296, 252, 208, 164, 120];
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const NIGHT = "#063454";
const ORANGE = "#ff8c04";
const INK = "#0b2a40";

function at(radius: number, hour: number) {
  const angle = (hour / 24) * 2 * Math.PI;
  // Arrondi : le serveur et le navigateur doivent écrire exactement le même nombre
  return {
    x: Math.round((CENTER + radius * Math.sin(angle)) * 10) / 10,
    y: Math.round((CENTER - radius * Math.cos(angle)) * 10) / 10,
  };
}

function elapsed(radius: number, hour: number) {
  const end = at(radius, hour);
  return `M${CENTER} ${CENTER - radius} A${radius} ${radius} 0 ${hour > 12 ? 1 : 0} 1 ${end.x} ${end.y}`;
}

/** Un point proche de minuit tomberait sur le nom du canal : le nom se décale à côté. */
function labelShift(width: number, radius: number, hours: number[]) {
  const near = hours.map((h) => at(radius, h)).filter((p) => p.y < CENTER && Math.abs(p.x - CENTER) < width / 2 + 14);
  if (!near.length) return 0;
  const left = Math.min(...near.map((p) => p.x - CENTER));
  const right = Math.max(...near.map((p) => p.x - CENTER));
  const toRight = right + 16 + width / 2;
  const toLeft = left - 16 - width / 2;
  return Math.abs(toLeft) < toRight ? toLeft : toRight;
}

/** Cadran de 24 heures : un anneau par canal, un point par publication. */
export default function Dial({
  posts,
  now,
  place,
  onNight = false,
  dimmed = [],
  description,
  className,
}: {
  posts: DialPost[];
  /** Heure décimale, ou null tant qu'elle n'est pas connue */
  now: number | null;
  place: string;
  onNight?: boolean;
  /** Canaux absents de la marque, affichés en retrait */
  dimmed?: ChannelType[];
  description: string;
  className?: string;
}) {
  const c = onNight
    ? { bg: NIGHT, ring: "rgba(255,255,255,.2)", text: "#c9d6df", label: "#fff", mark: "#fff", past: 0.55 }
    : { bg: "#fff", ring: "rgba(6,52,84,.16)", text: "#5c7080", label: INK, mark: NIGHT, past: 0.5 };

  const minutes = now === null ? 0 : Math.floor(now * 60 + 0.001);
  const clock =
    now === null ? "" : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  const handStart = at(74, now ?? 0);
  const handEnd = at(312, now ?? 0);

  return (
    <svg viewBox="0 0 720 720" role="img" aria-label={description} className={cn("block h-auto w-full", className)}>
      {RADII.map((r) => (
        <circle key={r} cx={CENTER} cy={CENTER} r={r} fill="none" stroke={c.ring} strokeWidth="1.5" />
      ))}

      {HOURS.filter((h) => h % 6 !== 0).map((h) => {
        const a = at(318, h);
        const b = at(326, h);
        return <line key={h} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c.text} strokeWidth="1.5" />;
      })}
      <g fill={c.text} fontSize="17" fontWeight="500" textAnchor="middle">
        <text x="360" y="24">0 h</text>
        <text x="698" y="366">6 h</text>
        <text x="360" y="712">12 h</text>
        <text x="22" y="366">18 h</text>
      </g>

      {now !== null && (
        <>
          {CHANNELS.map((channel, i) =>
            dimmed.includes(channel.type) || now < 0.01 ? null : (
              <path
                key={channel.type}
                d={elapsed(RADII[i], now)}
                fill="none"
                stroke={c.mark}
                strokeOpacity={c.past}
                strokeWidth="2.5"
              />
            )
          )}
          <line x1={handStart.x} y1={handStart.y} x2={handEnd.x} y2={handEnd.y} stroke={ORANGE} strokeWidth="2.5" />
        </>
      )}

      {/* Les noms passent sur les anneaux, les points sur les noms */}
      {CHANNELS.map((channel, i) => {
        const width = channel.label.length * 9 + 14;
        const y = CENTER - RADII[i];
        const x =
          CENTER + labelShift(width, RADII[i], posts.filter((p) => p.channel === channel.type).map((p) => p.hour));
        return (
          <g key={channel.type}>
            <rect x={x - width / 2} y={y - 12} width={width} height="24" fill={c.bg} />
            <text
              x={x}
              y={y + 6}
              textAnchor="middle"
              fontSize="16"
              fontWeight="500"
              fill={dimmed.includes(channel.type) ? c.text : c.label}
            >
              {channel.label}
            </text>
          </g>
        );
      })}

      {posts.map((post) => {
        const ring = CHANNELS.findIndex((channel) => channel.type === post.channel);
        if (ring < 0) return null;
        const { x, y } = at(RADII[ring], post.hour);
        if (post.state === "published")
          return <circle key={post.id} cx={x} cy={y} r="9" fill={c.mark} stroke={c.bg} strokeWidth="4" />;
        if (post.state === "scheduled")
          return <circle key={post.id} cx={x} cy={y} r="13" fill={ORANGE} stroke={c.bg} strokeWidth="4" />;
        return <circle key={post.id} cx={x} cy={y} r="10" fill={c.bg} stroke={ORANGE} strokeWidth="3.5" />;
      })}

      <circle cx={CENTER} cy={CENTER} r="70" fill={ORANGE} />
      <g fill={INK} textAnchor="middle">
        <text x={CENTER} y="358" fontSize="36" fontWeight="600">
          {clock}
        </text>
        <text x={CENTER} y="382" fontSize="16" fontWeight="500">
          {place}
        </text>
      </g>
    </svg>
  );
}
