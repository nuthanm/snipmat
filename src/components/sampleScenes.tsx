/**
 * Illustrated demo "photos" for the how-it-works stage.
 * Each scene is split into a background and a subject layer (same 200×250
 * canvas) so the animation can peel the background away and leave the subject
 * on the transparency checker — exactly what a real cutout does.
 * `p` prefixes gradient/filter ids: a scene renders several times on a page.
 */
import type { ReactElement } from "react";

type Layer = (p: string) => ReactElement;

export type SampleScene = {
  id: string;
  label: string;
  bg: Layer;
  subject: Layer;
};

const VB = "0 0 200 250";

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox={VB} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {children}
    </svg>
  );
}

/* ---------- 1. Portrait · city at dusk ---------- */

const portraitBg: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#27345e" />
        <stop offset="0.55" stopColor="#b8667f" />
        <stop offset="1" stopColor="#f6b391" />
      </linearGradient>
      <filter id={`${p}-blur`}>
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
    </defs>
    <rect width="200" height="250" fill={`url(#${p}-sky)`} />
    <g filter={`url(#${p}-blur)`}>
      <g fill="#1c2340">
        <rect x="-4" y="120" width="34" height="140" />
        <rect x="26" y="96" width="30" height="160" />
        <rect x="54" y="138" width="26" height="120" />
        <rect x="120" y="108" width="30" height="150" />
        <rect x="146" y="84" width="28" height="170" />
        <rect x="172" y="128" width="32" height="130" />
      </g>
      <g fill="#ffd27a" opacity="0.8">
        <rect x="32" y="108" width="4" height="5" />
        <rect x="44" y="108" width="4" height="5" />
        <rect x="32" y="122" width="4" height="5" />
        <rect x="44" y="136" width="4" height="5" />
        <rect x="152" y="96" width="4" height="5" />
        <rect x="164" y="110" width="4" height="5" />
        <rect x="152" y="124" width="4" height="5" />
        <rect x="128" y="120" width="4" height="5" />
        <rect x="6" y="132" width="4" height="5" />
        <rect x="182" y="140" width="4" height="5" />
      </g>
      <g fill="#ffe3a6">
        <circle cx="22" cy="200" r="11" opacity="0.45" />
        <circle cx="178" cy="190" r="14" opacity="0.4" />
        <circle cx="160" cy="226" r="8" opacity="0.55" />
        <circle cx="40" cy="232" r="7" opacity="0.5" />
        <circle cx="186" cy="60" r="6" opacity="0.35" />
        <circle cx="14" cy="70" r="5" opacity="0.3" />
      </g>
    </g>
  </Svg>
);

const portraitSubject: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-skin`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f3c6a2" />
        <stop offset="1" stopColor="#d9946c" />
      </linearGradient>
      <linearGradient id={`${p}-knit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e7ad45" />
        <stop offset="1" stopColor="#c98a26" />
      </linearGradient>
    </defs>
    {/* hair behind */}
    <path
      d="M62 122C58 80 80 64 101 64c25 0 42 18 38 60 1 34 8 58 14 78H48c6-20 14-44 14-80Z"
      fill="#3a2317"
    />
    {/* neck */}
    <path d="M88 150h24v40c-6 6-18 6-24 0Z" fill="#cf8b63" />
    {/* sweater */}
    <path
      d="M28 250c2-36 22-56 52-62 6 8 34 8 40 0 30 6 50 26 52 62Z"
      fill={`url(#${p}-knit)`}
    />
    <path d="M80 188c6 10 34 10 40 0l4 6c-10 12-38 12-48 0Z" fill="#b97b1f" />
    <g stroke="#b97b1f" strokeWidth="1.2" opacity="0.6">
      <path d="M60 214v36M74 206v44M126 206v44M140 214v36" />
    </g>
    {/* ears + earrings */}
    <ellipse cx="70" cy="124" rx="5" ry="8" fill="#d9966f" />
    <ellipse cx="130" cy="124" rx="5" ry="8" fill="#d9966f" />
    <circle cx="70" cy="135" r="2.6" fill="#f2cf5b" />
    <circle cx="130" cy="135" r="2.6" fill="#f2cf5b" />
    {/* face */}
    <ellipse cx="100" cy="120" rx="30" ry="36" fill={`url(#${p}-skin)`} />
    <ellipse cx="86" cy="134" rx="6" ry="4" fill="#e77a7a" opacity="0.25" />
    <ellipse cx="114" cy="134" rx="6" ry="4" fill="#e77a7a" opacity="0.25" />
    <path d="M82 112c4-3 9-3 13-1M105 111c4-2 9-2 13 1" stroke="#3a2317" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    <ellipse cx="89" cy="122" rx="3.2" ry="3.8" fill="#2a1a14" />
    <ellipse cx="111" cy="122" rx="3.2" ry="3.8" fill="#2a1a14" />
    <circle cx="90" cy="121" r="1" fill="#fff" />
    <circle cx="112" cy="121" r="1" fill="#fff" />
    <path d="M100 124c-1 6-3 10-5 12 3 1 6 1 8 0" stroke="#b9714d" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <path d="M90 143c6 5 14 5 20 0-4 6-16 6-20 0Z" fill="#c4566a" stroke="#c4566a" strokeWidth="1.5" strokeLinejoin="round" />
    {/* bangs */}
    <path
      d="M68 120C64 86 86 72 104 74c20 2 34 18 29 46-4-16-14-26-30-28-14 0-28 10-35 28Z"
      fill="#4a2d1e"
    />
    <path d="M96 78c-10 6-16 14-18 24" stroke="#6b4430" strokeWidth="2" fill="none" strokeLinecap="round" />
  </Svg>
);

/* ---------- 2. Sneaker · studio ---------- */

const sneakerBg: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-wall`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe3d4" />
        <stop offset="1" stopColor="#f6b8a2" />
      </linearGradient>
      <radialGradient id={`${p}-shadow`}>
        <stop offset="0" stopColor="#7a3b2a" stopOpacity="0.4" />
        <stop offset="1" stopColor="#7a3b2a" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="200" height="250" fill={`url(#${p}-wall)`} />
    <path d="M30 196V92a70 70 0 0 1 140 0v104Z" fill="#fdeee5" />
    <path d="M170 92v104h8V92a78 78 0 0 0-2-18 70 70 0 0 1-6 18Z" fill="#f3c9b6" />
    <rect x="0" y="196" width="200" height="54" fill="#f0a690" />
    <ellipse cx="100" cy="196" rx="86" ry="14" fill="#f7c4b1" />
    <ellipse cx="104" cy="200" rx="74" ry="8" fill={`url(#${p}-shadow)`} />
    <path d="M178 40c-14 18-12 40 2 58M186 52c-8 10-8 22 0 32" stroke="#e9a48b" strokeWidth="3" fill="none" opacity="0.6" />
  </Svg>
);

const sneakerSubject: Layer = () => (
  <Svg>
    {/* gum outsole */}
    <path d="M24 186c0 8 6 13 16 13h128c9 0 14-6 12-13Z" fill="#c98a4b" />
    {/* midsole */}
    <path d="M26 178c-1 6 1 10 6 11h138c8 0 11-4 9-11Z" fill="#fbfaf6" stroke="#ddd5cc" strokeWidth="1" />
    {/* upper */}
    <path
      d="M30 179c-3-17 3-33 20-37l28-6c12-20 30-28 44-26 10 2 16 10 22 20 15 12 32 24 34 49Z"
      fill="#2e5b87"
    />
    {/* toe cap */}
    <path d="M140 130c18 10 36 24 38 49h-30c0-18-3-34-8-49Z" fill="#f4f1ea" />
    {/* heel tab */}
    <path d="M30 179c-3-17 2-30 12-35l6 35Z" fill="#e4573a" />
    {/* side panel wave */}
    <path d="M58 174c20-18 50-28 82-26-22 8-46 20-60 31Z" fill="#f4f1ea" />
    {/* collar */}
    <path d="M76 137c14-8 34-10 46-26-14 2-32 10-44 24Z" fill="#1d3f60" />
    {/* laces */}
    <g stroke="#f4f1ea" strokeWidth="3" strokeLinecap="round">
      <path d="M100 122l8 6M110 118l9 6M120 116l9 7M128 120l8 8" />
    </g>
    <g fill="#1d3f60">
      <circle cx="98" cy="127" r="1.6" />
      <circle cx="108" cy="123" r="1.6" />
      <circle cx="118" cy="121" r="1.6" />
      <circle cx="127" cy="125" r="1.6" />
    </g>
    {/* stitching */}
    <path d="M34 172c30-2 80-4 140 0" stroke="#9fb6cc" strokeWidth="1" strokeDasharray="3 3" fill="none" />
  </Svg>
);

/* ---------- 3. Dog · beach ---------- */

const dogBg: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7cc3e6" />
        <stop offset="1" stopColor="#d6f0fb" />
      </linearGradient>
      <linearGradient id={`${p}-sand`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4dcaa" />
        <stop offset="1" stopColor="#e5bf80" />
      </linearGradient>
    </defs>
    <rect width="200" height="250" fill={`url(#${p}-sky)`} />
    <circle cx="156" cy="52" r="26" fill="#fff6d0" opacity="0.5" />
    <circle cx="156" cy="52" r="16" fill="#fff3c0" />
    <path d="M20 46c8-6 20-6 28 0M30 40c6-4 14-4 20 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.8" />
    <rect x="0" y="132" width="200" height="34" fill="#2b8db3" />
    <path d="M0 140c20-3 40 3 60 0s40-3 60 0 40 3 80 0" stroke="#7ccbe3" strokeWidth="2" fill="none" />
    <path d="M0 152c24-3 44 3 70 0s44-3 64 0 44 3 66 0" stroke="#7ccbe3" strokeWidth="2" fill="none" opacity="0.7" />
    <path d="M0 164c30 6 60-4 100 2s70-2 100 2v82H0Z" fill={`url(#${p}-sand)`} />
    <path d="M0 166c30 6 60-4 100 2s70-2 100 2" stroke="#fff" strokeWidth="3" fill="none" opacity="0.8" />
    <g fill="#d9a668">
      <ellipse cx="30" cy="222" rx="5" ry="2" />
      <ellipse cx="172" cy="214" rx="4" ry="2" />
      <ellipse cx="150" cy="238" rx="6" ry="2" />
    </g>
    <path d="M34 120l6-8 6 8Z" fill="#fff" opacity="0.9" />
  </Svg>
);

const dogSubject: Layer = () => (
  <Svg>
    <path d="M132 222c26-2 38-26 28-46" stroke="#c98238" strokeWidth="10" strokeLinecap="round" fill="none" />
    {/* body */}
    <path d="M60 238c-4-38 4-80 40-90 36 10 44 52 40 90Z" fill="#d9984f" />
    <path d="M80 238c-2-30 6-60 20-66 14 6 22 36 20 66Z" fill="#f0c68a" />
    {/* legs */}
    <rect x="76" y="196" width="15" height="42" rx="7" fill="#cf8a43" />
    <rect x="109" y="196" width="15" height="42" rx="7" fill="#cf8a43" />
    <ellipse cx="83" cy="238" rx="10" ry="5" fill="#ecbd7c" />
    <ellipse cx="117" cy="238" rx="10" ry="5" fill="#ecbd7c" />
    {/* collar */}
    <path d="M74 146c16 10 36 10 52 0l-2 8c-16 8-32 8-48 0Z" fill="#d6453b" />
    <circle cx="100" cy="160" r="4.5" fill="#f2cf5b" stroke="#b58a1d" strokeWidth="1" />
    {/* ears */}
    <path d="M70 96c-15 6-17 34-8 50 9-5 15-22 15-42Z" fill="#b5702c" />
    <path d="M130 96c15 6 17 34 8 50-9-5-15-22-15-42Z" fill="#b5702c" />
    {/* head */}
    <ellipse cx="100" cy="112" rx="33" ry="31" fill="#dd9d55" />
    <ellipse cx="100" cy="92" rx="14" ry="8" fill="#e8b06c" opacity="0.7" />
    {/* muzzle */}
    <ellipse cx="100" cy="128" rx="19" ry="14" fill="#f2d19c" />
    <ellipse cx="100" cy="120" rx="7" ry="5" fill="#2a1a14" />
    <ellipse cx="98" cy="118.5" rx="2" ry="1.2" fill="#fff" opacity="0.6" />
    <path d="M100 125v5M100 130c-4 4-9 4-11 1M100 130c4 4 9 4 11 1" stroke="#2a1a14" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <path d="M95 133c0 7 10 7 10 0Z" fill="#e0697a" />
    {/* eyes */}
    <circle cx="87" cy="106" r="4.4" fill="#2a1a14" />
    <circle cx="113" cy="106" r="4.4" fill="#2a1a14" />
    <circle cx="88.4" cy="104.6" r="1.3" fill="#fff" />
    <circle cx="114.4" cy="104.6" r="1.3" fill="#fff" />
    <ellipse cx="86" cy="98" rx="4" ry="2" fill="#efbf7d" />
    <ellipse cx="114" cy="98" rx="4" ry="2" fill="#efbf7d" />
  </Svg>
);

/* ---------- 4. Hiker · mountains ---------- */

const hikerBg: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9cc0e4" />
        <stop offset="1" stopColor="#ffdcae" />
      </linearGradient>
    </defs>
    <rect width="200" height="250" fill={`url(#${p}-sky)`} />
    <path d="M-10 150L40 80l30 36 40-60 44 62 26-26 30 58Z" fill="#8fa9c4" />
    <path d="M110 56l14 20-8-2-6 8-6-8-8 3Z" fill="#fff" />
    <path d="M40 80l10 14-6-1-4 6-4-5-6 2Z" fill="#fff" />
    <path d="M-10 180l46-56 34 34 40-44 50 50 50-20v86H-10Z" fill="#5d7f9e" />
    <rect x="0" y="160" width="200" height="16" fill="#fff" opacity="0.25" />
    <path d="M-10 250v-52c40-14 80-10 110-2s70 6 110-8v62Z" fill="#3f6b5b" />
    <g fill="#2c4d3f">
      <path d="M14 214l10-28 10 28Z" />
      <path d="M28 220l8-22 8 22Z" />
      <path d="M160 206l11-30 11 30Z" />
      <path d="M176 212l8-22 8 22Z" />
    </g>
  </Svg>
);

const hikerSubject: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-skin`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e8b08a" />
        <stop offset="1" stopColor="#c98b66" />
      </linearGradient>
    </defs>
    <path d="M88 150h24v40c-6 6-18 6-24 0Z" fill="#b97b58" />
    {/* jacket */}
    <path d="M30 250c2-38 24-58 54-64 6 6 26 6 32 0 30 6 52 26 54 64Z" fill="#d9503b" />
    <path d="M84 186c4 10 28 10 32 0l6 4c-4 14-40 14-44 0Z" fill="#a8382a" />
    <path d="M100 196v54" stroke="#8f2f22" strokeWidth="2" />
    <path d="M58 196c-4 20-4 40-2 54h12c-2-16 0-34 4-52Z" fill="#2f3a40" />
    <path d="M142 196c4 20 4 40 2 54h-12c2-16 0-34-4-52Z" fill="#2f3a40" />
    <rect x="57" y="222" width="12" height="6" rx="2" fill="#5b6870" />
    <rect x="131" y="222" width="12" height="6" rx="2" fill="#5b6870" />
    {/* ears */}
    <ellipse cx="73" cy="126" rx="5" ry="8" fill="#c98b66" />
    <ellipse cx="127" cy="126" rx="5" ry="8" fill="#c98b66" />
    {/* face */}
    <ellipse cx="100" cy="124" rx="27" ry="32" fill={`url(#${p}-skin)`} />
    <path d="M74 124c0 26 14 38 26 38s26-12 26-38c-6 12-14 16-26 16s-20-4-26-16Z" fill="#6b4a33" />
    <path d="M90 140c6-4 14-4 20 0-6 2-14 2-20 0Z" fill="#553826" />
    <path d="M94 145c4 2 8 2 12 0" stroke="#9c5a4a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    <path d="M84 115c4-2 8-2 12 0M104 115c4-2 8-2 12 0" stroke="#4a3122" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    <ellipse cx="90" cy="123" rx="2.8" ry="3.3" fill="#2a1a14" />
    <ellipse cx="110" cy="123" rx="2.8" ry="3.3" fill="#2a1a14" />
    <path d="M100 124c-1 5-2 8-4 10 2 1 5 1 7 0" stroke="#a9694a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    {/* beanie */}
    <path d="M71 112c-2-28 13-42 29-42s31 14 29 42Z" fill="#2f6f8f" />
    <rect x="69" y="102" width="62" height="14" rx="5" fill="#245a75" />
    <g stroke="#1d4a61" strokeWidth="1.4">
      <path d="M78 103v12M86 103v12M94 103v12M102 103v12M110 103v12M118 103v12M126 103v12" />
    </g>
    <circle cx="100" cy="68" r="8" fill="#f2e8d5" />
  </Svg>
);

/* ---------- 5. Plant · living room ---------- */

const plantBg: Layer = (p) => (
  <Svg>
    <defs>
      <linearGradient id={`${p}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b98a5e" />
        <stop offset="1" stopColor="#8f6440" />
      </linearGradient>
    </defs>
    <rect width="200" height="250" fill="#e9dcc8" />
    <rect x="112" y="24" width="72" height="120" fill="#cfe4ee" stroke="#fbf7f0" strokeWidth="6" />
    <path d="M148 24v120M112 84h72" stroke="#fbf7f0" strokeWidth="4" />
    <path d="M112 144l-50 106h60l62-106Z" fill="#fff6dc" opacity="0.45" />
    <rect x="14" y="70" width="60" height="5" fill="#a77b52" />
    <rect x="20" y="52" width="10" height="18" fill="#6f8f7a" />
    <rect x="34" y="56" width="16" height="14" fill="#d9a46a" />
    <circle cx="60" cy="62" r="8" fill="#c86b54" />
    <rect x="0" y="196" width="200" height="54" fill={`url(#${p}-floor)`} />
    <path d="M0 210h200M0 228h200" stroke="#7d5636" strokeWidth="1" opacity="0.5" />
    <ellipse cx="100" cy="206" rx="42" ry="6" fill="#5c3f26" opacity="0.35" />
  </Svg>
);

const plantSubject: Layer = () => (
  <Svg>
    <g>
      <path d="M100 150C92 110 80 70 74 40c14 26 24 66 30 106Z" fill="#2f7d4f" />
      <path d="M102 150c2-44 10-86 24-118-4 40-10 80-14 118Z" fill="#3a9160" />
      <path d="M98 150c-14-30-34-54-52-68 26 10 44 36 58 66Z" fill="#2a6f46" />
      <path d="M104 150c12-28 34-52 54-62-22 16-40 38-48 64Z" fill="#2f7d4f" />
      <path d="M100 150c0-36 2-74 2-110 6 38 6 76 4 112Z" fill="#459e6c" />
      <g stroke="#c6d98a" strokeWidth="1.4" fill="none" opacity="0.8">
        <path d="M78 52c8 26 16 56 22 92" />
        <path d="M120 44c-6 30-10 66-12 102" />
        <path d="M103 50c1 30 1 60 0 96" />
      </g>
    </g>
    <path d="M70 150h60l-8 54H78Z" fill="#c8693f" />
    <rect x="66" y="144" width="68" height="12" rx="2" fill="#d97a4d" />
    <path d="M76 170h48" stroke="#a9532f" strokeWidth="2" opacity="0.6" />
  </Svg>
);

export const SAMPLE_SCENES: SampleScene[] = [
  { id: "portrait", label: "Portrait · city at dusk", bg: portraitBg, subject: portraitSubject },
  { id: "sneaker", label: "Product · studio sneaker", bg: sneakerBg, subject: sneakerSubject },
  { id: "dog", label: "Pet · beach day", bg: dogBg, subject: dogSubject },
  { id: "hiker", label: "Person · mountain trail", bg: hikerBg, subject: hikerSubject },
  { id: "plant", label: "Plant · living room", bg: plantBg, subject: plantSubject },
];
