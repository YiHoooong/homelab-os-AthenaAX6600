import { tr } from "../i18n/index.ts";
import type { EthernetPort } from "../types/network";

export type AthenaView = "front" | "rear";

const isUp = (p?: EthernetPort) => Boolean(p?.status?.startsWith("up"));

export function AthenaGlyphIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-label="JDCloud Athena AX6600">
      <defs>
        <linearGradient id="athena-body" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2b313c" />
          <stop offset="55%" stopColor="#171b22" />
          <stop offset="100%" stopColor="#0d1015" />
        </linearGradient>
        <linearGradient id="athena-side" x1="44" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b4352" />
          <stop offset="100%" stopColor="#1b2029" />
        </linearGradient>
        <linearGradient id="athena-screen" x1="18" y1="16" x2="40" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#09131d" />
          <stop offset="100%" stopColor="#0f1f2e" />
        </linearGradient>
      </defs>
      {/* Shadow */}
      <ellipse cx="32" cy="58" rx="18" ry="3.2" fill="#000" opacity="0.28" />
      {/* Main vertical tower body */}
      <path d="M16 10 Q16 7 19 7 L43 7 Q46 7 46 10 L46 53 Q46 56 43 56 L19 56 Q16 56 16 53 Z" fill="url(#athena-body)" stroke="#475569" strokeWidth="1.2" />
      {/* Subtle 3D right bevel */}
      <path d="M44 8 L50 11 Q51 12 51 14 L51 52 Q51 54 49 55 L44 56 Z" fill="url(#athena-side)" opacity="0.85" />
      {/* Top vents */}
      <line x1="21" y1="10.5" x2="41" y2="10.5" stroke="#64748b" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
      {/* Iconic Athena Front Dot-Matrix LED Screen */}
      <rect x="19.5" y="16" width="23" height="15" rx="2.5" fill="url(#athena-screen)" stroke="#334155" strokeWidth="0.9" />
      <text x="31" y="24.5" textAnchor="middle" fill="#38bdf8" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, monospace" letterSpacing="0.4">
        AX6600
      </text>
      <circle cx="24" cy="28" r="0.9" fill="#22c55e" />
      <circle cx="28" cy="28" r="0.9" fill="#38bdf8" />
      <circle cx="32" cy="28" r="0.9" fill="#38bdf8" />
      <circle cx="36" cy="28" r="0.9" fill="#38bdf8" opacity="0.5" />
      {/* Subtle bottom status bar */}
      <rect x="26" y="49" width="10" height="1.8" rx="0.9" fill="#38bdf8" opacity="0.85" />
    </svg>
  );
}

export function AthenaAX6600Chassis({
  ports = [],
  view = "front",
  active,
  onSelect,
}: {
  ports?: EthernetPort[];
  view?: AthenaView;
  active?: string;
  onSelect?: (id: string) => void;
}) {
  const portList = [
    { id: "WAN", match: ["wan", "eth0"], label: "2.5G WAN", x: 258 },
    { id: "LAN1", match: ["lan1", "eth1"], label: "LAN1", x: 350 },
    { id: "LAN2", match: ["lan2", "eth2"], label: "LAN2", x: 442 },
    { id: "LAN3", match: ["lan3", "eth3"], label: "LAN3", x: 534 },
    { id: "LAN4", match: ["lan4", "eth4"], label: "LAN4", x: 626 },
  ];

  const findPort = (keys: string[]) =>
    ports.find((p) => keys.includes(p.id.toLowerCase()));

  if (view === "rear") {
    return (
      <svg viewBox="0 0 960 440" className="w-full max-w-[720px] mx-auto select-none" role="img" aria-label="JDCloud Athena AX6600 Rear Panel">
        <defs>
          <linearGradient id="ax-rear-body" x1="140" y1="40" x2="820" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#262c36" />
            <stop offset="50%" stopColor="#161a21" />
            <stop offset="100%" stopColor="#0f1217" />
          </linearGradient>
        </defs>
        <rect x="120" y="34" width="720" height="366" rx="22" fill="url(#ax-rear-body)" stroke="#3b4454" strokeWidth="2.5" />
        {/* Top ventilation grille */}
        <g opacity="0.35">
          {Array.from({ length: 28 }, (_, i) => (
            <rect key={i} x={165 + i * 23} y="62" width="12" height="44" rx="4" fill="#090b0e" stroke="#475569" strokeWidth="0.8" />
          ))}
        </g>
        <text x="480" y="148" textAnchor="middle" fill="#94a3b8" fontSize="15" fontWeight="600" letterSpacing="2">
          JDCLOUD ATHENA AX6600 · RE-CS-02 · REAR I/O
        </text>
        {/* DC-12V */}
        <g transform="translate(178, 224)">
          <circle cx="26" cy="34" r="18" fill="#090c10" stroke="#475569" strokeWidth="2" />
          <circle cx="26" cy="34" r="6" fill="#94a3b8" />
          <text x="26" y="76" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="ui-monospace, monospace">DC 12V</text>
        </g>
        {/* 5 RJ45 Ports: 2.5G WAN + LAN1-LAN4 */}
        {portList.map((pt) => {
          const p = findPort(pt.match);
          const up = isUp(p);
          const selected = active?.toUpperCase() === pt.id;
          return (
            <g
              key={pt.id}
              transform={`translate(${pt.x}, 224)`}
              style={{ cursor: onSelect ? "pointer" : "default" }}
              onClick={() => onSelect?.(pt.id)}
            >
              <rect
                x="0"
                y="0"
                width="74"
                height="58"
                rx="8"
                fill="#0b0f15"
                stroke={selected ? "#38bdf8" : up ? "#22c55e" : "#475569"}
                strokeWidth={selected ? 2.5 : 1.6}
              />
              <path d="M12 10 H62 V34 H53 V42 H21 V34 H12 Z" fill="#171e29" stroke="#334155" strokeWidth="1" />
              {/* Link LEDs */}
              <circle cx="15" cy="48" r="3.5" fill={up ? "#22c55e" : "#334155"} />
              <circle cx="59" cy="48" r="3.5" fill={up ? "#f59e0b" : "#334155"} />
              <text x="37" y="76" textAnchor="middle" fill={up ? "#e2e8f0" : "#94a3b8"} fontSize="12" fontWeight="600" fontFamily="ui-monospace, monospace">
                {pt.label}
              </text>
            </g>
          );
        })}
        {/* USB 3.0 */}
        <g transform="translate(722, 232)">
          <rect x="0" y="0" width="54" height="24" rx="4" fill="#090c10" stroke="#3b82f6" strokeWidth="1.6" />
          <rect x="6" y="7" width="42" height="7" rx="1.5" fill="#2563eb" />
          <text x="27" y="68" textAnchor="middle" fill="#60a5fa" fontSize="12" fontFamily="ui-monospace, monospace">USB 3.0</text>
        </g>
        <text x="480" y="365" textAnchor="middle" fill="#64748b" fontSize="12" fontFamily="ui-monospace, monospace">
          Qualcomm IPQ6010 Quad-Core A53 · QCN9074 Tri-Band Wi-Fi 6 · NSS 11.4 Hardware Offload
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 960 440" className="w-full max-w-[720px] mx-auto select-none" role="img" aria-label="JDCloud Athena AX6600 Front View">
      <defs>
        <linearGradient id="ax-front-body" x1="280" y1="28" x2="680" y2="412" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2a313d" />
          <stop offset="50%" stopColor="#161b23" />
          <stop offset="100%" stopColor="#0d1016" />
        </linearGradient>
        <linearGradient id="ax-front-side" x1="650" y1="40" x2="720" y2="395" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#394252" />
          <stop offset="100%" stopColor="#171c24" />
        </linearGradient>
        <linearGradient id="ax-oled" x1="340" y1="95" x2="620" y2="235" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06101a" />
          <stop offset="100%" stopColor="#0b1d2e" />
        </linearGradient>
      </defs>
      {/* Floor shadow */}
      <ellipse cx="485" cy="414" rx="230" ry="14" fill="#000" opacity="0.26" />
      {/* Tower front face */}
      <rect x="290" y="28" width="370" height="376" rx="26" fill="url(#ax-front-body)" stroke="#3f4a5c" strokeWidth="2.5" />
      {/* Subtle 3D side bevel */}
      <path d="M652 38 L692 58 Q700 62 700 72 L700 374 Q700 384 690 388 L652 400 Z" fill="url(#ax-front-side)" opacity="0.88" />
      {/* Top vent slots */}
      <g opacity="0.45">
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={338 + i * 23} y="46" width="12" height="6" rx="3" fill="#64748b" />
        ))}
      </g>
      {/* Iconic Athena Dot-Matrix LED Display */}
      <rect x="342" y="96" width="266" height="142" rx="14" fill="url(#ax-oled)" stroke="#1e3a5f" strokeWidth="2" />
      <text x="475" y="152" textAnchor="middle" fill="#38bdf8" fontSize="34" fontWeight="700" fontFamily="ui-monospace, SFMono-Regular, monospace" letterSpacing="3">
        AX6600
      </text>
      <text x="475" y="186" textAnchor="middle" fill="#7dd3fc" fontSize="13" fontFamily="ui-monospace, monospace" letterSpacing="1.5">
        ATHENA · LIBWRT NSS
      </text>
      {/* Live status dots */}
      <g transform="translate(396, 206)">
        <circle cx="0" cy="0" r="4" fill="#22c55e" />
        <text x="10" y="4" fill="#94a3b8" fontSize="11" fontFamily="ui-monospace, monospace">2.4G</text>
        <circle cx="66" cy="0" r="4" fill="#38bdf8" />
        <text x="76" y="4" fill="#94a3b8" fontSize="11" fontFamily="ui-monospace, monospace">5.8G</text>
        <circle cx="132" cy="0" r="4" fill="#a855f7" />
        <text x="142" y="4" fill="#94a3b8" fontSize="11" fontFamily="ui-monospace, monospace">NSS</text>
      </g>
      {/* Bottom LED strip & brand */}
      <rect x="425" y="346" width="100" height="4" rx="2" fill="#38bdf8" opacity="0.85" />
      <text x="475" y="376" textAnchor="middle" fill="#64748b" fontSize="12" fontWeight="600" letterSpacing="2">
        {tr("京东云无线宝 · 雅典娜")}
      </text>
    </svg>
  );
}
