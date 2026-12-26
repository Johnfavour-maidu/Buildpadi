// Animated hero picture: a house goes up block by block while a crane works,
// the roof drops on, the lights come on and trust badges pop up. Then it loops.
// Pure SVG + CSS (no JavaScript), so it is light and works on any phone.

const CYCLE = 13; // seconds for one full build
const ROWS = 6;
const COLS = 6;
const BW = 40; // block width
const BH = 22; // block height
const LEFT = 92;
const GROUND = 330;

type Block = { x: number; y: number; w: number; i: number };

function blocks(): Block[] {
  const out: Block[] = [];
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    const y = GROUND - (r + 1) * BH;
    const offset = r % 2 === 0 ? 0 : BW / 2;
    // Running bond: odd rows start and end with half blocks.
    const xs: Array<[number, number]> = [];
    if (offset) xs.push([LEFT, BW / 2]);
    for (let c = 0; c < COLS; c++) {
      const x = LEFT + offset + c * BW;
      const w = Math.min(BW, LEFT + COLS * BW - x);
      if (w > 0) xs.push([x, w]);
    }
    for (const [x, w] of xs) out.push({ x, y, w, i: i++ });
  }
  return out;
}

/** Keyframes that make an element appear at `start`% and vanish with everything at the end. */
function appear(name: string, start: number, from: string) {
  const end = start + 3.5;
  return `@keyframes ${name}{0%,${start}%{opacity:0;transform:${from}}${end}%,88%{opacity:1;transform:none}94%,100%{opacity:0;transform:none}}`;
}

export function HeroScene() {
  const list = blocks();
  const total = list.length;
  let css = "";
  for (const b of list) {
    const start = 2 + (b.i / total) * 34;
    css += appear(`hb${b.i}`, +start.toFixed(2), "translateY(-46px)");
    css += `.hb${b.i}{animation:hb${b.i} ${CYCLE}s cubic-bezier(.3,1.4,.5,1) infinite both}`;
  }
  css += appear("hroof", 40, "translateY(-80px)");
  css += `.hroof{animation:hroof ${CYCLE}s cubic-bezier(.3,1.3,.5,1) infinite both}`;
  css += appear("hdoor", 47, "scaleY(0)");
  css += `.hdoor{transform-origin:bottom;transform-box:fill-box;animation:hdoor ${CYCLE}s ease-out infinite both}`;
  ["hw1", "hw2", "hw3"].forEach((n, k) => {
    css += `@keyframes ${n}{0%,45%{fill:#142d61;opacity:0}47%,${51 + k * 3}%{fill:#142d61;opacity:1}${54 + k * 3}%,88%{fill:#fcd34d;opacity:1}94%,100%{fill:#142d61;opacity:0}}`;
    css += `.${n}{animation:${n} ${CYCLE}s ease-out infinite both}`;
  });
  ["hc1", "hc2", "hc3"].forEach((n, k) => {
    css += appear(n, 58 + k * 6, "translateY(14px) scale(.9)");
    css += `.${n}{animation:${n} ${CYCLE}s cubic-bezier(.3,1.4,.5,1) infinite both}`;
  });
  css += appear("hflag", 44, "scale(0)");
  css += `.hflag{transform-origin:bottom left;transform-box:fill-box;animation:hflag ${CYCLE}s ease-out infinite both}`;

  return (
    <div className="hero-scene relative mx-auto aspect-[6/5] w-full max-w-lg select-none" aria-hidden>
      <style>{css}</style>
      <svg viewBox="0 0 480 400" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="hglow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#04a57a" stopOpacity=".35" />
            <stop offset="100%" stopColor="#04a57a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hground" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#1c3a78" />
            <stop offset="100%" stopColor="#0b2150" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Glow and drifting dust */}
        <circle cx="210" cy="210" r="190" fill="url(#hglow)" className="hero-glow" />
        {[...Array(10)].map((_, k) => (
          <circle
            key={k}
            cx={40 + ((k * 47) % 400)}
            cy={60 + ((k * 83) % 220)}
            r={k % 3 === 0 ? 2 : 1.3}
            fill="#a9b8d8"
            className="hero-dust"
            style={{ animationDelay: `${(k * 0.7) % 5}s` }}
          />
        ))}

        {/* Ground */}
        <rect x="20" y={GROUND} width="440" height="50" fill="url(#hground)" />
        <line x1="20" x2="460" y1={GROUND} y2={GROUND} stroke="#a9b8d8" strokeOpacity=".5" strokeWidth="2" />

        {/* Crane */}
        <g stroke="#04a57a" strokeWidth="3" fill="none" strokeLinecap="round">
          <line x1="410" y1={GROUND} x2="410" y2="58" />
          <line x1="430" y1={GROUND} x2="430" y2="58" />
          {[...Array(11)].map((_, k) => {
            const y1 = GROUND - k * 25;
            return <line key={k} x1="410" y1={y1} x2="430" y2={y1 - 25} strokeWidth="1.5" />;
          })}
          <line x1="190" y1="58" x2="462" y2="58" />
          <line x1="190" y1="70" x2="410" y2="70" strokeWidth="1.5" />
          {[...Array(9)].map((_, k) => (
            <line key={k} x1={196 + k * 24} y1="70" x2={208 + k * 24} y2="58" strokeWidth="1.2" />
          ))}
          <line x1="420" y1="30" x2="200" y2="58" strokeWidth="1.2" />
          <line x1="420" y1="30" x2="460" y2="58" strokeWidth="1.2" />
          <line x1="420" y1="30" x2="420" y2="58" strokeWidth="2" />
        </g>
        <rect x="446" y="58" width="18" height="20" rx="2" fill="#04a57a" />
        <rect x="402" y="74" width="36" height="22" rx="3" fill="#e8f8f2" stroke="#04a57a" strokeWidth="2" />
        <rect x="408" y="79" width="14" height="10" rx="1.5" fill="#0b2150" />

        {/* Trolley, cable and swinging load */}
        <g className="hero-trolley">
          <rect x="250" y="70" width="18" height="7" rx="2" fill="#e8f8f2" />
          <g className="hero-hook">
            <line x1="259" y1="77" x2="259" y2="150" stroke="#d6deee" strokeWidth="1.5" />
            <path d="M253 150 h12 l-6 8 z" fill="#d6deee" />
            <rect x="239" y="158" width="40" height="20" rx="3" fill="#e2e8f0" stroke="#0b2150" strokeWidth="2" />
          </g>
        </g>

        {/* Walls */}
        {list.map((b) => (
          <rect
            key={b.i}
            className={`hb${b.i}`}
            x={b.x + 1}
            y={b.y + 1}
            width={b.w - 2}
            height={BH - 2}
            rx="2.5"
            fill={b.i % 5 === 0 ? "#cbd5e1" : "#e2e8f0"}
            stroke="#0b2150"
            strokeWidth="1.5"
          />
        ))}

        {/* Door and windows */}
        <g className="hdoor">
          <rect x="190" y="264" width="44" height="66" rx="3" fill="#0f2556" stroke="#04a57a" strokeWidth="2.5" />
          <circle cx="226" cy="300" r="2.5" fill="#04a57a" />
        </g>
        <rect className="hw1" x="114" y="250" width="44" height="36" rx="3" stroke="#0b2150" strokeWidth="2.5" />
        <rect className="hw2" x="266" y="250" width="44" height="36" rx="3" stroke="#0b2150" strokeWidth="2.5" />
        <rect className="hw3" x="196" y="212" width="32" height="26" rx="3" stroke="#0b2150" strokeWidth="2.5" />

        {/* Roof */}
        <g className="hroof">
          <polygon points="74,200 350,200 212,118" fill="#04a57a" stroke="#036f52" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="74,200 350,200 342,192 82,192" fill="#036f52" opacity=".6" />
          <circle cx="212" cy="166" r="11" fill="#0b2150" />
          <circle cx="212" cy="166" r="6" fill="#fcd34d" className="hw3" />
        </g>
        <g className="hflag">
          <line x1="212" y1="118" x2="212" y2="88" stroke="#e8f8f2" strokeWidth="2" />
          <path d="M212 88 l22 6 l-22 6 z" fill="#fcd34d" />
        </g>
      </svg>

      {/* Trust badges */}
      <div className="hc1 absolute top-[8%] left-0 sm:-left-4">
        <span className="hero-chip">
          <span className="hero-chip-dot bg-leaf-500">✓</span> Supplier verified
        </span>
      </div>
      <div className="hc2 absolute top-[34%] right-0 sm:-right-2">
        <span className="hero-chip">
          <span className="hero-chip-dot bg-amber-400 text-navy-900">₦</span> ₦480,000 held safely
        </span>
      </div>
      <div className="hc3 absolute bottom-[6%] left-[4%]">
        <span className="hero-chip">
          <span className="hero-chip-dot bg-sky-500">📍</span> Site photo · Lekki, 10:42am
        </span>
      </div>
    </div>
  );
}

/** "One app for ___" with the last word rolling through what Buildpadi covers. */
export function RollingWords({ words }: { words: string[] }) {
  const n = words.length;
  // Each word holds, then slides up to the next. The first word is repeated at the end for a seamless loop.
  const pos = (k: number) => `translateY(${((-k * 100) / (n + 1)).toFixed(3)}%)`;
  const seg = 100 / n;
  let frames = "";
  for (let k = 0; k < n; k++) {
    const start = k * seg;
    // hold word k, then slide to word k+1 during the last 12% of its slot
    frames += `${start.toFixed(2)}%,${(start + seg * 0.88).toFixed(2)}%{transform:${pos(k)}}`;
  }
  frames += `100%{transform:${pos(n)}}`;
  const css = `@keyframes bp-roll{${frames}}.bp-roll{animation:bp-roll ${n * 2.2}s cubic-bezier(.7,0,.3,1) infinite}`;
  return (
    <span className="relative inline-flex h-[1.45em] overflow-hidden align-bottom">
      <style>{css}</style>
      <span className="bp-roll flex h-max flex-col self-start text-leaf-500">
        {[...words, words[0]].map((w, i) => (
          <span key={i} className="h-[1.45em] leading-[1.45em] whitespace-nowrap">
            {w}
          </span>
        ))}
      </span>
    </span>
  );
}
