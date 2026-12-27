import React, { useEffect, useRef, useState } from 'react';

type CoatTheme = 'crimson' | 'violet';
type FreezeMode = 'idle' | 'freezing' | 'frozen' | 'thawing';

type BuddyExpression =
  | 'happy'
  | 'wink'
  | 'strain'
  | 'tongue'
  | 'surprised'
  | 'laugh'
  | 'smirk'
  | 'determined'
  | 'dizzy';

type BuddyActivity =
  | 'walk'
  | 'skate'
  | 'climb'
  | 'dance'
  | 'slip'
  | 'wave'
  | 'hop'
  | 'mission-climb'
  | 'mission-door'
  | 'mission-funny'
  | 'mission-return'
  | 'freeze-play'
  | 'freeze-throw'
  | 'freeze-dodge';

interface CoatPalette {
  coat: string;
  shade: string;
  fur: string;
  scarf: string;
  beanie: string;
  pom: string;
  boots: string;
  mitts: string;
}

const COAT_PALETTES: Record<CoatTheme, CoatPalette> = {
  crimson: {
    coat: '#E11D48',
    shade: '#9F1239',
    fur: '#FFF1F2',
    scarf: '#FDE047',
    beanie: '#1E3A8A',
    pom: '#FFFFFF',
    boots: '#D97706',
    mitts: '#FDE047',
  },
  violet: {
    coat: '#7C3AED',
    shade: '#4C1D95',
    fur: '#E0F2FE',
    scarf: '#38BDF8',
    beanie: '#EC4899',
    pom: '#FBCFE8',
    boots: '#0284C7',
    mitts: '#F472B6',
  },
};

const FUNNY_WORDS = ['Heh!', 'Ta-da!', 'Whew!', 'Boop!', 'Open!', 'Gotcha!', 'Hee-hee!'];
const FUNNY_EXPRESSIONS: BuddyExpression[] = ['tongue', 'wink', 'surprised', 'laugh', 'smirk'];
const IDLE_FREEZE_MS = 60_000; // 1 minute of inactivity
const FREEZE_DURATION_MS = 8_500; // Slow inward freeze from corners/edges to middle
const THAW_DURATION_MS = 1_350; // Smooth reverse retreat back to corners/edges

const ROPE_RIGHT_PX = 18;
const BUDDY_SIZE_CSS = '0.7cm'; // 7mm (~26.5px at 96dpi)
const BUDDY_SIZE_PX = 27;
const BUDDY_HALF_PX = 13.5;

interface BuddyRenderState {
  activity: BuddyActivity;
  expression: BuddyExpression;
  facing: 1 | -1;
  bubble: string;
  doorOpen: number;
  doorSide: 'left' | 'right';
}

interface BuddyRuntime {
  id: number;
  theme: CoatTheme;
  x: number;
  y: number;
  homeRatio: number;
  vx: number;
  activity: BuddyActivity;
  expression: BuddyExpression;
  facing: 1 | -1;
  timer: number;
  phaseTime: number;
  bubble: string;
  climbUp: boolean;
  mission: {
    targetX: number;
    targetY: number;
    startX: number;
    startY: number;
    phase: 'climb' | 'door' | 'funny' | 'return';
    elapsed: number;
    doorSide: 'left' | 'right';
    doorOpen: number;
    funnyExpr: BuddyExpression;
    funnyWord: string;
  } | null;
  arenaAngle: number;
  throwCooldown: number;
  hitTimer: number;
}

interface Snowball {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  targetBuddyId: number;
  progress: number;
  speed: number;
  arc: number;
}

interface BurstEffect {
  id: number;
  x: number;
  y: number;
  text: string;
  age: number;
  color: string;
}

const SNOWFLAKES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 98) + 1,
  delay: (i * 0.43) % 7,
  duration: 6 + (i % 6) * 1.4,
  size: 2.5 + (i % 4) * 1.4,
  drift: (i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 6),
}));

function BuddyFace({ expression }: { expression: BuddyExpression }) {
  switch (expression) {
    case 'strain':
      return (
        <g stroke="#1E1B4B" strokeWidth="1.7" strokeLinecap="round" fill="none">
          <path d="M14.5 14.5 L17.2 16 L14.5 17.5" />
          <path d="M25.5 14.5 L22.8 16 L25.5 17.5" />
          <path d="M16.5 21 Q18 19.6 20 21 Q22 22.4 23.5 21" />
          <path d="M28.5 11 Q30.2 13.8 28.5 15 Q26.8 13.8 28.5 11Z" fill="#38BDF8" stroke="none" />
        </g>
      );
    case 'tongue':
      return (
        <g>
          <path d="M14.5 15.5 L17.5 16.5" stroke="#1E1B4B" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="24" cy="15.8" r="1.5" fill="#1E1B4B" />
          <path d="M16.5 20 Q20 23.5 23.5 20" stroke="#1E1B4B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d="M18.8 21.5 Q20 25.2 21.8 21.5 Z" fill="#FB7185" stroke="#9F1239" strokeWidth="0.6" />
        </g>
      );
    case 'wink':
      return (
        <g>
          <circle cx="16" cy="15.8" r="1.55" fill="#1E1B4B" />
          <circle cx="16.5" cy="15.3" r="0.5" fill="#FFFFFF" />
          <path d="M22.2 16.2 Q24 14.3 25.8 16.2" stroke="#1E1B4B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M16.5 20.2 Q20 23.2 23.6 19.8" stroke="#1E1B4B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <circle cx="15.8" cy="15.6" r="1.9" fill="#1E1B4B" />
          <circle cx="24.2" cy="15.6" r="1.9" fill="#1E1B4B" />
          <circle cx="16.4" cy="15" r="0.65" fill="#FFFFFF" />
          <circle cx="24.8" cy="15" r="0.65" fill="#FFFFFF" />
          <ellipse cx="20" cy="21.4" rx="2.1" ry="2.4" fill="#9F1239" stroke="#1E1B4B" strokeWidth="1" />
        </g>
      );
    case 'laugh':
      return (
        <g>
          <path d="M14.2 16.2 Q16 14 17.8 16.2" stroke="#1E1B4B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M22.2 16.2 Q24 14 25.8 16.2" stroke="#1E1B4B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M16 19.8 Q20 24.4 24 19.8 Z" fill="#9F1239" stroke="#1E1B4B" strokeWidth="1" />
          <path d="M17.5 21.6 Q20 23.3 22.5 21.6" fill="#FB7185" />
        </g>
      );
    case 'smirk':
      return (
        <g>
          <circle cx="16" cy="15.8" r="1.5" fill="#1E1B4B" />
          <circle cx="24" cy="15.8" r="1.5" fill="#1E1B4B" />
          <path d="M14.5 13.4 L17.6 14.2" stroke="#1E1B4B" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M17 21 Q21 21.5 24.2 19.4" stroke="#1E1B4B" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'determined':
      return (
        <g>
          <path d="M14 13.2 L17.8 14.6" stroke="#1E1B4B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M26 13.2 L22.2 14.6" stroke="#1E1B4B" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="16" cy="16.2" r="1.45" fill="#1E1B4B" />
          <circle cx="24" cy="16.2" r="1.45" fill="#1E1B4B" />
          <path d="M17 21.2 L23 20.6" stroke="#1E1B4B" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'dizzy':
      return (
        <g stroke="#1E1B4B" strokeWidth="1.35" fill="none" strokeLinecap="round">
          <path d="M14.5 14.6 L17.5 17.6 M17.5 14.6 L14.5 17.6" />
          <path d="M22.5 14.6 L25.5 17.6 M25.5 14.6 L22.5 17.6" />
          <circle cx="20" cy="21.4" r="1.5" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="16" cy="15.8" r="1.55" fill="#1E1B4B" />
          <circle cx="24" cy="15.8" r="1.55" fill="#1E1B4B" />
          <circle cx="16.5" cy="15.2" r="0.55" fill="#FFFFFF" />
          <circle cx="24.5" cy="15.2" r="0.55" fill="#FFFFFF" />
          <path d="M16.8 20 Q20 22.8 23.2 20" stroke="#1E1B4B" strokeWidth="1.45" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

function BuddySprite({ theme, state }: { theme: CoatTheme; state: BuddyRenderState }) {
  const p = COAT_PALETTES[theme];
  const isDancing = state.activity === 'dance';
  const isSkating = state.activity === 'skate';
  const isClimbing =
    state.activity === 'climb' ||
    state.activity === 'mission-climb' ||
    state.activity === 'mission-return';
  const isWalking = state.activity === 'walk';
  const isPulling = state.activity === 'mission-door';
  const isFunny = state.activity === 'mission-funny';
  const isThrowing = state.activity === 'freeze-throw';
  const isSlipping = state.activity === 'slip';

  const bodyAnimClass = isDancing
    ? 'buddy-anim-dance'
    : isClimbing
    ? 'buddy-anim-climb'
    : isSkating
    ? 'buddy-anim-skate'
    : isWalking
    ? 'buddy-anim-walk'
    : isPulling
    ? 'buddy-anim-pull'
    : isSlipping
    ? 'buddy-anim-slip'
    : isFunny
    ? 'buddy-anim-funny'
    : 'buddy-anim-idle';

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: BUDDY_SIZE_CSS, height: BUDDY_SIZE_CSS }}
    >
      {state.bubble && (
        <div
          className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded-full text-[8px] font-bold leading-none bg-white text-slate-900 border border-fuchsia-400 shadow-lg pointer-events-none buddy-pop-in"
          style={{ zIndex: 5 }}
        >
          {state.bubble}
        </div>
      )}

      {isDancing && (
        <span className="absolute -top-3 -right-1 text-[9px] font-bold text-pink-300 buddy-note-float pointer-events-none">
          ♪
        </span>
      )}

      {isSlipping && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[8px] text-amber-300 buddy-spin-slow pointer-events-none">
          ✦ ✦
        </span>
      )}

      {isSkating && (
        <span
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-7 h-1 rounded-full opacity-80 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(125,211,252,0.95), transparent)',
            filter: 'blur(0.4px)',
          }}
        />
      )}

      <div
        style={{
          width: BUDDY_SIZE_CSS,
          height: BUDDY_SIZE_CSS,
          transform: isFunny ? 'scaleX(1)' : `scaleX(${state.facing})`,
          transition: 'transform 140ms ease-out',
        }}
      >
        <svg
          viewBox="0 0 40 42"
          className={`w-full h-full overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] ${bodyAnimClass}`}
        >
          {!isClimbing && <ellipse cx="20" cy="40" rx="10" ry="2.2" fill="rgba(15,23,42,0.38)" />}

          <g>
            <rect x="13.5" y="32" width="5" height="6" rx="2" fill="#1E293B" />
            <rect x="21.5" y="32" width="5" height="6" rx="2" fill="#1E293B" />
            <rect x="11.5" y="35.5" width="7.8" height="4.2" rx="2" fill={p.boots} />
            <rect x="21" y="35.5" width="7.8" height="4.2" rx="2" fill={p.boots} />
            {isSkating && (
              <>
                <line x1="10" y1="40.5" x2="20" y2="40.5" stroke="#BAE6FD" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="20" y1="40.5" x2="30" y2="40.5" stroke="#BAE6FD" strokeWidth="1.4" strokeLinecap="round" />
              </>
            )}
          </g>

          <g
            className={
              isDancing || state.activity === 'wave' || isClimbing || isPulling || isThrowing
                ? 'buddy-arm-left-wave'
                : ''
            }
            style={{ transformOrigin: '11px 25px' }}
          >
            <path d="M11 25 L5 22.5" stroke={p.coat} strokeWidth="4.6" strokeLinecap="round" />
            <circle cx="4.5" cy="22.2" r="2.7" fill={p.mitts} />
          </g>

          <g
            className={
              isDancing || state.activity === 'wave' || isClimbing || isPulling || isThrowing
                ? 'buddy-arm-right-wave'
                : ''
            }
            style={{ transformOrigin: '29px 25px' }}
          >
            <path d="M29 25 L35 22.5" stroke={p.coat} strokeWidth="4.6" strokeLinecap="round" />
            <circle cx="35.5" cy="22.2" r="2.7" fill={p.mitts} />
          </g>

          <path
            d="M11 21 Q20 19 29 21 L32.2 33 Q32.5 35.5 29.5 35.5 L10.5 35.5 Q7.5 35.5 7.8 33 Z"
            fill={p.coat}
            stroke={p.shade}
            strokeWidth="1.2"
          />
          <line x1="20" y1="22" x2="20" y2="35" stroke={p.fur} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="8.2" y="33.4" width="23.6" height="2.6" rx="1.3" fill={p.fur} />

          <rect x="12" y="19.5" width="16" height="3.8" rx="1.9" fill={p.scarf} />
          <path d="M23.5 22.5 L26 28.5 L22.6 29.2 L20.8 22.8 Z" fill={p.scarf} />

          <circle cx="20" cy="15.5" r="11.2" fill={p.fur} stroke={p.shade} strokeWidth="0.9" />
          <circle cx="20" cy="16.2" r="8.8" fill="#FDE6D2" />
          <ellipse cx="13.8" cy="18.6" rx="1.9" ry="1.1" fill="rgba(244,63,94,0.34)" />
          <ellipse cx="26.2" cy="18.6" rx="1.9" ry="1.1" fill="rgba(244,63,94,0.34)" />

          <BuddyFace expression={state.expression} />

          <path d="M10.5 12 Q11.2 3.8 20 3.8 Q28.8 3.8 29.5 12 Z" fill={p.beanie} />
          <rect x="9.8" y="10.2" width="20.4" height="3.2" rx="1.6" fill={p.fur} />
          <circle cx="20" cy="2.6" r="2.9" fill={p.pom} />
        </svg>
      </div>
    </div>
  );
}

function CornerFrost({ corner, progress }: { corner: 'tl' | 'tr' | 'bl' | 'br'; progress: number }) {
  const transformOrigin =
    corner === 'tl'
      ? '0 0'
      : corner === 'tr'
      ? '100% 0'
      : corner === 'bl'
      ? '0 100%'
      : '100% 100%';
  const flipX = corner === 'tr' || corner === 'br' ? -1 : 1;
  const flipY = corner === 'bl' || corner === 'br' ? -1 : 1;
  const scale = 0.18 + progress * 1.15;

  return (
    <div
      className="fixed pointer-events-none"
      style={{
        top: corner === 'tl' || corner === 'tr' ? 0 : 'auto',
        bottom: corner === 'bl' || corner === 'br' ? 0 : 'auto',
        left: corner === 'tl' || corner === 'bl' ? 0 : 'auto',
        right: corner === 'tr' || corner === 'br' ? 0 : 'auto',
        width: '48vw',
        height: '48vh',
        transformOrigin,
        transform: `scale(${scale})`,
        opacity: Math.min(1, progress * 1.35),
      }}
    >
      <svg
        viewBox="0 0 320 260"
        preserveAspectRatio="none"
        className="w-full h-full"
        style={{ transform: `scale(${flipX}, ${flipY})` }}
      >
        <defs>
          <radialGradient id={`frost-grad-${corner}`} cx="0%" cy="0%" r="100%">
            <stop offset="0%" stopColor="rgba(224,242,254,0.88)" />
            <stop offset="38%" stopColor="rgba(125,211,252,0.52)" />
            <stop offset="72%" stopColor="rgba(56,189,248,0.22)" />
            <stop offset="100%" stopColor="rgba(186,230,253,0)" />
          </radialGradient>
        </defs>
        <path
          d="M0 0 L310 0 Q245 36 225 78 Q170 68 152 128 Q110 112 96 176 Q50 166 28 248 L0 260 Z"
          fill={`url(#frost-grad-${corner})`}
        />
        <g stroke="rgba(240,249,255,0.82)" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M0 0 L76 46 L142 30 L196 68" />
          <path d="M76 46 L86 92 L134 114" />
          <path d="M0 0 L44 96 L32 168 L62 214" />
          <path d="M44 96 L96 128 L124 186" />
          <path d="M142 30 L166 6" />
          <path d="M0 0 L118 82 L182 142 L248 164" />
        </g>
        <g fill="rgba(255,255,255,0.7)">
          <polygon points="62,28 66,38 76,42 66,46 62,56 58,46 48,42 58,38" />
          <polygon points="116,96 119,103 126,106 119,109 116,116 113,109 106,106 113,103" />
          <polygon points="36,132 39,138 45,141 39,144 36,150 33,144 27,141 33,138" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Global companion overlay (video update removed):
 * - 2 mini winter-coat buddies (0.7cm / 7mm each, crimson & violet) moving, skating, climbing, dancing & playing.
 * - Side climbing rope: 4cm length × 0.4mm width, red & white spiral round style.
 * - Button-click mission: nearest buddy climbs to clicked button, opens hard door, turns back with funny expression, climbs back.
 * - 1-minute idle ice freeze: ice creeps slowly from all 4 corners & sides to middle while the 2 buddies snowball-fight;
 *   clicking anywhere or pressing a key smoothly thaws the ice back out to the corners.
 */
export function WinterBuddiesOverlay() {
  const buddyDomRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ropeDomRef = useRef<HTMLDivElement | null>(null);
  const doorDomRef = useRef<HTMLDivElement | null>(null);
  const tetherDomRef = useRef<HTMLDivElement | null>(null);
  const snowballLayerRef = useRef<HTMLDivElement | null>(null);
  const burstLayerRef = useRef<HTMLDivElement | null>(null);

  const [buddyStates, setBuddyStates] = useState<BuddyRenderState[]>([
    { activity: 'walk', expression: 'happy', facing: 1, bubble: '', doorOpen: 0, doorSide: 'right' },
    { activity: 'skate', expression: 'happy', facing: -1, bubble: '', doorOpen: 0, doorSide: 'right' },
  ]);

  const [freezeMode, setFreezeMode] = useState<FreezeMode>('idle');
  const [freezeProgress, setFreezeProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const freezeModeRef = useRef<FreezeMode>('idle');
  const freezeProgressRef = useRef(0);
  const lastActivityRef = useRef(Date.now());
  const buddiesRef = useRef<BuddyRuntime[]>([]);
  const snowballsRef = useRef<Snowball[]>([]);
  const burstsRef = useRef<BurstEffect[]>([]);
  const nextIdRef = useRef(1);
  const lastSyncedStatesRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
      return;
    }

    const vw = () => window.innerWidth;
    const vh = () => window.innerHeight;
    const floorY = () => Math.max(120, vh() - BUDDY_SIZE_PX - 10);
    const ropeX = () => vw() - ROPE_RIGHT_PX - BUDDY_HALF_PX;
    const ropeTopY = () => Math.max(90, floorY() - 151); // 4cm ≈ 151px

    buddiesRef.current = [
      {
        id: 0,
        theme: 'crimson',
        x: Math.max(30, vw() * 0.3),
        y: floorY(),
        homeRatio: 0.3,
        vx: 44,
        activity: 'walk',
        expression: 'happy',
        facing: 1,
        timer: 4.5,
        phaseTime: 0,
        bubble: '',
        climbUp: true,
        mission: null,
        arenaAngle: 0,
        throwCooldown: 1.0,
        hitTimer: 0,
      },
      {
        id: 1,
        theme: 'violet',
        x: Math.max(90, vw() * 0.72),
        y: floorY(),
        homeRatio: 0.72,
        vx: -58,
        activity: 'skate',
        expression: 'happy',
        facing: -1,
        timer: 5.0,
        phaseTime: 1.8,
        bubble: '',
        climbUp: true,
        mission: null,
        arenaAngle: Math.PI,
        throwCooldown: 1.7,
        hitTimer: 0,
      },
    ];

    const syncReactStatesIfChanged = () => {
      const next: BuddyRenderState[] = buddiesRef.current.map((b) => ({
        activity: b.activity,
        expression: b.expression,
        facing: b.facing,
        bubble: b.bubble,
        doorOpen: b.mission ? b.mission.doorOpen : 0,
        doorSide: b.mission ? b.mission.doorSide : 'right',
      }));
      const sig = JSON.stringify(next);
      if (sig !== lastSyncedStatesRef.current) {
        lastSyncedStatesRef.current = sig;
        setBuddyStates(next);
      }
    };

    const setFreeze = (mode: FreezeMode) => {
      freezeModeRef.current = mode;
      setFreezeMode(mode);
    };

    const pickNextAmbient = (b: BuddyRuntime) => {
      const pool: BuddyActivity[] = ['walk', 'skate', 'dance', 'hop', 'slip', 'wave', 'climb'];
      if (b.id === 1 && Math.random() < 0.36) {
        b.activity = 'climb';
        b.climbUp = true;
        b.expression = 'determined';
        b.timer = 5.5;
        b.bubble = '';
        return;
      }
      const next = pool[Math.floor(Math.random() * pool.length)];
      b.activity = next;
      b.bubble = '';
      switch (next) {
        case 'walk':
          b.vx = (Math.random() < 0.5 ? -1 : 1) * (34 + Math.random() * 20);
          b.facing = b.vx >= 0 ? 1 : -1;
          b.expression = 'happy';
          b.timer = 3.5 + Math.random() * 3;
          break;
        case 'skate':
          b.vx = (Math.random() < 0.5 ? -1 : 1) * (88 + Math.random() * 35);
          b.facing = b.vx >= 0 ? 1 : -1;
          b.expression = Math.random() < 0.5 ? 'laugh' : 'wink';
          b.timer = 3.2 + Math.random() * 2.5;
          break;
        case 'dance':
          b.vx = 0;
          b.expression = Math.random() < 0.5 ? 'laugh' : 'happy';
          b.timer = 3.2 + Math.random() * 2.2;
          break;
        case 'hop':
          b.vx = 0;
          b.expression = 'surprised';
          b.timer = 1.9;
          break;
        case 'slip':
          b.vx = 0;
          b.expression = 'dizzy';
          b.bubble = 'Whoa!';
          b.timer = 2.0;
          break;
        case 'wave':
          b.vx = 0;
          b.expression = 'wink';
          b.bubble = Math.random() < 0.45 ? 'Hi!' : '';
          b.timer = 2.6;
          break;
        case 'climb':
          b.climbUp = true;
          b.expression = 'determined';
          b.timer = 6.0;
          break;
      }
    };

    const startThaw = () => {
      if (freezeModeRef.current === 'freezing' || freezeModeRef.current === 'frozen') {
        setFreeze('thawing');
        snowballsRef.current = [];
        burstsRef.current = [];
        if (snowballLayerRef.current) snowballLayerRef.current.innerHTML = '';
        if (burstLayerRef.current) burstLayerRef.current.innerHTML = '';
        buddiesRef.current.forEach((b) => {
          b.mission = null;
          b.activity = 'wave';
          b.expression = 'surprised';
          b.bubble = 'Brr!';
          b.timer = 1.6;
        });
        syncReactStatesIfChanged();
      }
      lastActivityRef.current = Date.now();
    };

    const onUserActivity = (e: Event) => {
      if (freezeModeRef.current === 'freezing' || freezeModeRef.current === 'frozen') {
        if (e.type === 'pointerdown' || e.type === 'keydown' || e.type === 'touchstart') {
          startThaw();
        }
        return;
      }
      lastActivityRef.current = Date.now();
    };

    const onGlobalClick = (e: MouseEvent) => {
      if (freezeModeRef.current === 'freezing' || freezeModeRef.current === 'frozen') {
        startThaw();
        return;
      }
      if (freezeModeRef.current === 'thawing') return;

      lastActivityRef.current = Date.now();

      const target = (e.target as HTMLElement | null)?.closest?.(
        'button, a[role="button"], [role="button"], input[type="submit"], input[type="button"]',
      ) as HTMLElement | null;
      if (!target) return;

      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const preferRight = rect.right + 48 < vw();
      const doorSide: 'left' | 'right' = preferRight ? 'right' : 'left';
      const targetX = preferRight
        ? Math.min(vw() - 48, rect.right + 4)
        : Math.max(14, rect.left - 34);
      const targetY = Math.max(46, Math.min(vh() - 52, rect.top + rect.height / 2 - BUDDY_HALF_PX));

      const buddies = buddiesRef.current;
      const free = buddies.filter((b) => !b.mission);
      const candidates = free.length > 0 ? free : buddies;
      let nearest = candidates[0];
      let bestDist = Infinity;
      for (const b of candidates) {
        const d = Math.hypot(b.x - targetX, b.y - targetY);
        if (d < bestDist) {
          bestDist = d;
          nearest = b;
        }
      }

      nearest.mission = {
        targetX,
        targetY,
        startX: nearest.x,
        startY: nearest.y,
        phase: 'climb',
        elapsed: 0,
        doorSide,
        doorOpen: 0,
        funnyExpr: FUNNY_EXPRESSIONS[Math.floor(Math.random() * FUNNY_EXPRESSIONS.length)],
        funnyWord: FUNNY_WORDS[Math.floor(Math.random() * FUNNY_WORDS.length)],
      };
      nearest.activity = 'mission-climb';
      nearest.expression = 'determined';
      nearest.bubble = 'Coming!';
      nearest.facing = targetX >= nearest.x ? 1 : -1;
      syncReactStatesIfChanged();
    };

    const onResize = () => {
      const fY = floorY();
      buddiesRef.current.forEach((b) => {
        if (!b.mission && freezeModeRef.current === 'idle') {
          b.x = Math.min(vw() - 40, Math.max(12, b.x));
          if (b.activity !== 'climb') b.y = fY;
        }
      });
    };

    window.addEventListener('pointermove', onUserActivity, { passive: true });
    window.addEventListener('pointerdown', onUserActivity, { passive: true });
    window.addEventListener('keydown', onUserActivity, { passive: true });
    window.addEventListener('wheel', onUserActivity, { passive: true });
    window.addEventListener('touchstart', onUserActivity, { passive: true });
    window.addEventListener('scroll', onUserActivity, { passive: true });
    window.addEventListener('click', onGlobalClick, true);
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let prevTime = performance.now();
    let lastProgressPush = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const fY = floorY();
      const rX = ropeX();
      const rTop = ropeTopY();
      const w = vw();
      const h = vh();

      // 1-minute idle freeze trigger (skipped during fullscreen exams)
      if (
        freezeModeRef.current === 'idle' &&
        !document.fullscreenElement &&
        Date.now() - lastActivityRef.current >= IDLE_FREEZE_MS
      ) {
        setFreeze('freezing');
        lastProgressPush = 0;
        buddiesRef.current.forEach((b, idx) => {
          b.mission = null;
          b.activity = 'freeze-play';
          b.expression = 'determined';
          b.bubble = idx === 0 ? 'Ice war!' : 'Catch!';
          b.timer = 1.6;
          b.throwCooldown = 0.9 + idx * 0.6;
        });
        syncReactStatesIfChanged();
      }

      if (freezeModeRef.current === 'freezing') {
        freezeProgressRef.current = Math.min(
          1,
          freezeProgressRef.current + (dt * 1000) / FREEZE_DURATION_MS,
        );
        if (freezeProgressRef.current >= 1) setFreeze('frozen');
        if (now - lastProgressPush > 45) {
          lastProgressPush = now;
          setFreezeProgress(freezeProgressRef.current);
        }
      } else if (freezeModeRef.current === 'thawing') {
        freezeProgressRef.current = Math.max(
          0,
          freezeProgressRef.current - (dt * 1000) / THAW_DURATION_MS,
        );
        if (now - lastProgressPush > 32) {
          lastProgressPush = now;
          setFreezeProgress(freezeProgressRef.current);
        }
        if (freezeProgressRef.current <= 0.002) {
          freezeProgressRef.current = 0;
          setFreezeProgress(0);
          setFreeze('idle');
          lastActivityRef.current = Date.now();
        }
      }

      const isInFreeze =
        freezeModeRef.current === 'freezing' || freezeModeRef.current === 'frozen';
      let someoneClimbingRope = false;
      let missionBuddyForVisuals: BuddyRuntime | null = null;

      for (const b of buddiesRef.current) {
        b.phaseTime += dt;

        // 2-buddy snowball play & fight inside the frozen screen
        if (isInFreeze) {
          b.arenaAngle += dt * (b.id === 1 ? -0.95 : 0.85);
          const rx = Math.min(180, w * 0.22);
          const ry = Math.min(100, h * 0.16);
          const cx = w / 2 - BUDDY_HALF_PX;
          const cy = h / 2 - 10;
          const targetX = cx + Math.cos(b.arenaAngle) * rx + Math.sin(b.phaseTime * 2.2) * 16;
          const targetY = cy + Math.sin(b.arenaAngle * 1.3) * ry;
          const dx = targetX - b.x;
          const dy = targetY - b.y;
          b.x += dx * Math.min(1, dt * 3.8);
          b.y += dy * Math.min(1, dt * 3.8);
          b.facing = dx >= -1 ? 1 : -1;

          if (b.hitTimer > 0) {
            b.hitTimer -= dt;
            b.activity = 'freeze-dodge';
            b.expression = 'surprised';
            if (b.hitTimer <= 0) b.bubble = '';
          } else {
            b.throwCooldown -= dt;
            if (b.throwCooldown <= 0 && freezeProgressRef.current > 0.22) {
              const other = buddiesRef.current[b.id === 0 ? 1 : 0];
              snowballsRef.current.push({
                id: nextIdRef.current++,
                fromX: b.x + BUDDY_HALF_PX,
                fromY: b.y + BUDDY_HALF_PX,
                toX: other.x + BUDDY_HALF_PX,
                toY: other.y + BUDDY_HALF_PX,
                targetBuddyId: other.id,
                progress: 0,
                speed: 1.6 + Math.random() * 0.35,
                arc: 42 + Math.random() * 28,
              });
              b.activity = 'freeze-throw';
              b.expression = 'laugh';
              b.bubble = Math.random() < 0.45 ? 'Throw!' : '';
              b.throwCooldown = 1.45 + Math.random() * 1.2;
              b.timer = 0.5;
            } else if (b.timer > 0) {
              b.timer -= dt;
              if (b.timer <= 0) {
                b.activity = 'freeze-play';
                b.expression = 'determined';
                b.bubble = '';
              }
            }
          }
          continue;
        }

        if (freezeModeRef.current === 'thawing') {
          const homeX = Math.max(24, Math.min(w - 58, w * b.homeRatio));
          b.x += (homeX - b.x) * Math.min(1, dt * 4.5);
          b.y += (fY - b.y) * Math.min(1, dt * 4.5);
          b.facing = homeX >= b.x ? 1 : -1;
          b.timer -= dt;
          if (b.timer <= 0) {
            b.bubble = '';
            b.activity = 'skate';
            b.expression = 'happy';
          }
          continue;
        }

        if (b.mission) {
          const m = b.mission;
          m.elapsed += dt;
          missionBuddyForVisuals = b;

          if (m.phase === 'climb') {
            const t = Math.min(1, m.elapsed / 0.72);
            const ease = 1 - Math.pow(1 - t, 3);
            b.x = m.startX + (m.targetX - m.startX) * ease;
            b.y = m.startY + (m.targetY - m.startY) * ease;
            b.activity = 'mission-climb';
            b.expression = 'determined';
            if (t >= 1) {
              m.phase = 'door';
              m.elapsed = 0;
              b.activity = 'mission-door';
              b.expression = 'strain';
              b.bubble = 'Hnnngh!';
              b.facing = m.doorSide === 'right' ? 1 : -1;
            }
          } else if (m.phase === 'door') {
            const t = Math.min(1, m.elapsed / 1.2);
            if (t < 0.65) {
              const tug = Math.sin(t * Math.PI * 6) * 3.5;
              b.x = m.targetX + (m.doorSide === 'right' ? -3 : 3) + tug;
              b.y = m.targetY;
              m.doorOpen = t > 0.42 ? (t - 0.42) * 1.1 : 0;
            } else {
              m.doorOpen = Math.min(1, (t - 0.55) / 0.25);
              b.x = m.targetX + (m.doorSide === 'right' ? -6 : 6);
              b.bubble = 'Pop!';
            }
            if (t >= 1) {
              m.phase = 'funny';
              m.elapsed = 0;
              b.activity = 'mission-funny';
              b.expression = m.funnyExpr;
              b.bubble = m.funnyWord;
              m.doorOpen = 1;
            }
          } else if (m.phase === 'funny') {
            const t = Math.min(1, m.elapsed / 1.2);
            b.y = m.targetY - Math.abs(Math.sin(t * Math.PI * 2.5)) * 6;
            if (t >= 1) {
              m.phase = 'return';
              m.elapsed = 0;
              b.activity = 'mission-return';
              b.expression = 'happy';
              b.bubble = 'Bye!';
              m.doorOpen = 0;
            }
          } else if (m.phase === 'return') {
            const t = Math.min(1, m.elapsed / 0.72);
            const ease = t * t * (3 - 2 * t);
            b.x = m.targetX + (m.startX - m.targetX) * ease;
            b.y = m.targetY + (fY - m.targetY) * ease;
            b.facing = m.startX >= m.targetX ? 1 : -1;
            if (t >= 1) {
              b.y = fY;
              b.mission = null;
              pickNextAmbient(b);
            }
          }
          continue;
        }

        b.timer -= dt;
        if (b.activity === 'climb') {
          someoneClimbingRope = true;
          const distToRope = rX - b.x;
          if (Math.abs(distToRope) > 6 && Math.abs(b.y - fY) < 4) {
            b.facing = distToRope > 0 ? 1 : -1;
            b.x += Math.sign(distToRope) * 85 * dt;
          } else {
            b.x += (rX - b.x) * Math.min(1, dt * 10);
            const climbSpeed = 52;
            if (b.climbUp) {
              b.y -= climbSpeed * dt;
              if (b.y <= rTop) {
                b.y = rTop;
                b.climbUp = false;
                b.expression = 'wink';
                b.bubble = 'Top!';
              }
            } else {
              b.y += climbSpeed * 1.15 * dt;
              if (b.y >= fY) {
                b.y = fY;
                b.bubble = '';
                pickNextAmbient(b);
              }
            }
          }
        } else {
          b.y += (fY - b.y) * Math.min(1, dt * 8);
          if (b.activity === 'walk' || b.activity === 'skate') {
            b.x += b.vx * dt;
            if (b.x < 14) {
              b.x = 14;
              b.vx = Math.abs(b.vx);
              b.facing = 1;
            } else if (b.x > w - 58) {
              b.x = w - 58;
              b.vx = -Math.abs(b.vx);
              b.facing = -1;
            }
          } else if (b.activity === 'hop') {
            b.y = fY - Math.abs(Math.sin(b.phaseTime * 7.2)) * 18;
          }
          if (b.timer <= 0) pickNextAmbient(b);
        }
      }

      buddiesRef.current.forEach((b, idx) => {
        const el = buddyDomRefs.current[idx];
        if (!el) return;
        el.style.transform = `translate3d(${Math.round(b.x)}px, ${Math.round(b.y)}px, 0)`;
      });

      if (ropeDomRef.current) {
        ropeDomRef.current.style.top = `${Math.round(rTop)}px`;
        ropeDomRef.current.style.transform = someoneClimbingRope
          ? `rotate(${(Math.sin(now * 0.011) * 3.2).toFixed(2)}deg)`
          : `rotate(${(Math.sin(now * 0.0018) * 0.6).toFixed(2)}deg)`;
      }

      if (missionBuddyForVisuals && missionBuddyForVisuals.mission) {
        const m = missionBuddyForVisuals.mission;
        const showingTether = m.phase === 'climb' || m.phase === 'return';
        if (tetherDomRef.current) {
          if (showingTether) {
            const anchorY = m.phase === 'climb' ? m.startY : fY;
            const dx = m.targetX - m.startX;
            const dy = m.targetY - anchorY;
            const len = Math.hypot(dx, dy);
            const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
            tetherDomRef.current.style.opacity = '1';
            tetherDomRef.current.style.left = `${Math.round(m.startX + BUDDY_HALF_PX)}px`;
            tetherDomRef.current.style.top = `${Math.round(anchorY + BUDDY_HALF_PX)}px`;
            tetherDomRef.current.style.width = `${Math.round(len)}px`;
            tetherDomRef.current.style.transform = `rotate(${angle.toFixed(1)}deg)`;
          } else {
            tetherDomRef.current.style.opacity = '0';
          }
        }
        if (doorDomRef.current) {
          const showingDoor = m.phase === 'door' || m.phase === 'funny';
          doorDomRef.current.style.opacity = showingDoor ? '1' : '0';
          doorDomRef.current.style.left = `${Math.round(
            m.targetX + (m.doorSide === 'right' ? 20 : -18),
          )}px`;
          doorDomRef.current.style.top = `${Math.round(m.targetY - 6)}px`;
          const leaf = doorDomRef.current.querySelector('[data-door-leaf]') as HTMLElement | null;
          if (leaf) {
            const deg = m.doorOpen * (m.doorSide === 'right' ? -108 : 108);
            leaf.style.transform = `perspective(120px) rotateY(${deg.toFixed(1)}deg)`;
          }
        }
      } else {
        if (tetherDomRef.current) tetherDomRef.current.style.opacity = '0';
        if (doorDomRef.current) doorDomRef.current.style.opacity = '0';
      }

      if (snowballLayerRef.current) {
        const nextBalls: Snowball[] = [];
        const fragments: string[] = [];
        for (const ball of snowballsRef.current) {
          ball.progress += dt * ball.speed;
          if (ball.progress >= 1) {
            const hitBuddy = buddiesRef.current[ball.targetBuddyId];
            if (hitBuddy) {
              hitBuddy.hitTimer = 0.72;
              hitBuddy.expression = 'surprised';
              hitBuddy.bubble = Math.random() < 0.5 ? 'Bonk!' : 'Hey!';
            }
            burstsRef.current.push({
              id: nextIdRef.current++,
              x: ball.toX,
              y: ball.toY,
              text: Math.random() < 0.5 ? 'POOF!' : 'SPLAT!',
              age: 0,
              color: '#E0F2FE',
            });
            continue;
          }
          const t = ball.progress;
          const x = ball.fromX + (ball.toX - ball.fromX) * t;
          const y = ball.fromY + (ball.toY - ball.fromY) * t - Math.sin(t * Math.PI) * ball.arc;
          fragments.push(
            `<div style="position:fixed;left:${Math.round(x - 4)}px;top:${Math.round(
              y - 4,
            )}px;width:8px;height:8px;border-radius:9999px;background:radial-gradient(circle at 30% 30%,#ffffff,#bae6fd);box-shadow:0 0 8px rgba(224,242,254,0.95);"></div>`,
          );
          nextBalls.push(ball);
        }
        snowballsRef.current = nextBalls;
        snowballLayerRef.current.innerHTML = fragments.join('');
      }

      if (burstLayerRef.current) {
        const nextBursts: BurstEffect[] = [];
        const bFrags: string[] = [];
        for (const br of burstsRef.current) {
          br.age += dt;
          if (br.age >= 0.65) continue;
          const alpha = Math.max(0, 1 - br.age / 0.65);
          const scale = 0.8 + br.age * 1.1;
          bFrags.push(
            `<div style="position:fixed;left:${Math.round(br.x - 18)}px;top:${Math.round(
              br.y - 16 - br.age * 18,
            )}px;opacity:${alpha.toFixed(2)};transform:scale(${scale.toFixed(
              2,
            )});font-size:9px;font-weight:800;color:${br.color};text-shadow:0 1px 6px rgba(14,165,233,0.95);letter-spacing:0.04em;">${br.text}</div>`,
          );
          nextBursts.push(br);
        }
        burstsRef.current = nextBursts;
        burstLayerRef.current.innerHTML = bFrags.join('');
      }

      syncReactStatesIfChanged();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onUserActivity);
      window.removeEventListener('pointerdown', onUserActivity);
      window.removeEventListener('keydown', onUserActivity);
      window.removeEventListener('wheel', onUserActivity);
      window.removeEventListener('touchstart', onUserActivity);
      window.removeEventListener('scroll', onUserActivity);
      window.removeEventListener('click', onGlobalClick, true);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (reducedMotion) return null;

  const isFreezingOrFrozen =
    freezeMode === 'freezing' || freezeMode === 'frozen' || freezeMode === 'thawing';
  const themes: CoatTheme[] = ['crimson', 'violet'];

  return (
    <div className="no-print fixed inset-0 pointer-events-none overflow-hidden z-[55]" aria-hidden="true">
      {isFreezingOrFrozen && (
        <div
          className="fixed inset-0 pointer-events-auto cursor-pointer"
          style={{
            backdropFilter: `blur(${(freezeProgress * 5.5).toFixed(2)}px) saturate(${(
              1 -
              freezeProgress * 0.25
            ).toFixed(2)})`,
            background: `radial-gradient(circle at 50% 50%, rgba(186,230,253,${(
              freezeProgress * 0.2
            ).toFixed(3)}) 0%, rgba(56,189,248,${(freezeProgress * 0.34).toFixed(
              3,
            )}) 58%, rgba(224,242,254,${(freezeProgress * 0.56).toFixed(3)}) 100%)`,
          }}
        >
          <div
            className="fixed top-0 left-0 right-0 pointer-events-none"
            style={{
              height: `${Math.round(freezeProgress * 52)}vh`,
              background:
                'linear-gradient(180deg, rgba(224,242,254,0.72) 0%, rgba(125,211,252,0.28) 45%, transparent 100%)',
            }}
          />
          <div
            className="fixed bottom-0 left-0 right-0 pointer-events-none"
            style={{
              height: `${Math.round(freezeProgress * 52)}vh`,
              background:
                'linear-gradient(0deg, rgba(224,242,254,0.72) 0%, rgba(125,211,252,0.28) 45%, transparent 100%)',
            }}
          />
          <div
            className="fixed top-0 bottom-0 left-0 pointer-events-none"
            style={{
              width: `${Math.round(freezeProgress * 52)}vw`,
              background:
                'linear-gradient(90deg, rgba(224,242,254,0.68) 0%, rgba(125,211,252,0.25) 45%, transparent 100%)',
            }}
          />
          <div
            className="fixed top-0 bottom-0 right-0 pointer-events-none"
            style={{
              width: `${Math.round(freezeProgress * 52)}vw`,
              background:
                'linear-gradient(270deg, rgba(224,242,254,0.68) 0%, rgba(125,211,252,0.25) 45%, transparent 100%)',
            }}
          />

          <CornerFrost corner="tl" progress={freezeProgress} />
          <CornerFrost corner="tr" progress={freezeProgress} />
          <CornerFrost corner="bl" progress={freezeProgress} />
          <CornerFrost corner="br" progress={freezeProgress} />

          {SNOWFLAKES.map((sf) => (
            <div
              key={sf.id}
              className="fixed -top-4 rounded-full bg-white/90 shadow-[0_0_6px_rgba(224,242,254,0.95)] pointer-events-none buddy-snowflake"
              style={{
                left: `${sf.left}%`,
                width: `${sf.size}px`,
                height: `${sf.size}px`,
                opacity: Math.min(0.95, freezeProgress * 1.2),
                animationDuration: `${sf.duration}s`,
                animationDelay: `${sf.delay}s`,
                ['--sf-drift' as string]: `${sf.drift}px`,
              }}
            />
          ))}

          {freezeProgress > 0.25 && (
            <div
              className="fixed bottom-16 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-sky-950/65 border border-sky-200/60 text-sky-50 text-xs font-medium shadow-[0_10px_30px_rgba(14,165,233,0.45)] backdrop-blur-md pointer-events-none"
              style={{ opacity: Math.min(1, (freezeProgress - 0.25) * 2.2) }}
            >
              Brr… screen froze from inactivity — click anywhere to thaw
            </div>
          )}
        </div>
      )}

      {/* Side climbing rope: 4cm length × 0.4mm width, red & white spiral */}
      <div
        ref={ropeDomRef}
        className="fixed pointer-events-none origin-top"
        style={{
          right: `${ROPE_RIGHT_PX}px`,
          width: '0.4mm',
          height: '4cm',
          borderRadius: '9999px',
          background:
            'repeating-linear-gradient(155deg, #EF4444 0px, #DC2626 2.5px, #FFFFFF 2.5px, #E2E8F0 5px)',
          boxShadow: '0 0 2px rgba(0,0,0,0.65), 0 0 5px rgba(248,113,113,0.55)',
          zIndex: 56,
        }}
      >
        <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-amber-400 border border-amber-800 shadow" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-red-600 border border-white shadow" />
      </div>

      {/* Mission climbing tether (0.4mm red & white) */}
      <div
        ref={tetherDomRef}
        className="fixed pointer-events-none opacity-0 transition-opacity duration-150 origin-left"
        style={{
          height: '0.4mm',
          borderRadius: '9999px',
          background:
            'repeating-linear-gradient(90deg, #EF4444 0px, #DC2626 3px, #FFFFFF 3px, #E2E8F0 6px)',
          boxShadow: '0 0 4px rgba(248,113,113,0.6)',
          zIndex: 56,
        }}
      />

      {/* Miniature hard door next to clicked button */}
      <div
        ref={doorDomRef}
        className="fixed pointer-events-none opacity-0 transition-opacity duration-150"
        style={{ width: '24px', height: '36px', zIndex: 57 }}
      >
        <div className="relative w-full h-full rounded-t-md border-2 border-amber-900 bg-slate-950/90 shadow-[0_0_16px_rgba(251,191,36,0.45)] overflow-visible">
          <div className="absolute inset-0 bg-gradient-to-t from-amber-300/90 via-fuchsia-200/75 to-white/95 rounded-t-[4px]" />
          <div
            data-door-leaf
            className="absolute inset-0 rounded-t-[3px] border border-amber-950 origin-left transition-transform duration-200"
            style={{
              background: 'linear-gradient(135deg, #92400E 0%, #78350F 55%, #451A03 100%)',
              boxShadow: 'inset 0 1px 0 rgba(254,243,199,0.3)',
            }}
          >
            <span className="absolute top-1 left-1 w-1 h-1 rounded-full bg-amber-300/80" />
            <span className="absolute bottom-1 left-1 w-1 h-1 rounded-full bg-amber-300/80" />
            <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300 border border-amber-900" />
          </div>
        </div>
      </div>

      {/* Snowball fight projectiles & poof bursts */}
      <div ref={snowballLayerRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 59 }} />
      <div ref={burstLayerRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 60 }} />

      {/* Exactly 2 mini 0.7cm (7mm) winter-coat buddies */}
      {themes.map((theme, idx) => (
        <div
          key={theme}
          ref={(el) => {
            buddyDomRefs.current[idx] = el;
          }}
          className="fixed top-0 left-0 pointer-events-none will-change-transform"
          style={{ zIndex: 58 }}
        >
          <BuddySprite theme={theme} state={buddyStates[idx]} />
        </div>
      ))}
    </div>
  );
}
