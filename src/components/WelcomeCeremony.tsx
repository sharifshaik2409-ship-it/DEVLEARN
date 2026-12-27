import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Code2, Scissors, Sparkles } from 'lucide-react';

const QUOTE_TEXT =
  "Your future shouldn't depend on what you know today, but on what you're willing to learn tomorrow.";

/** Synthesizes festive firework pops + joyful cheering/applause bursts via Web Audio API */
function playCelebrationAudio() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. Scissor snip click
    const snip = ctx.createOscillator();
    const snipGain = ctx.createGain();
    snip.type = 'triangle';
    snip.frequency.setValueAtTime(1400, now);
    snip.frequency.exponentialRampToValueAtTime(280, now + 0.08);
    snipGain.gain.setValueAtTime(0.18, now);
    snipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    snip.connect(snipGain).connect(ctx.destination);
    snip.start(now);
    snip.stop(now + 0.1);

    // 2. Firecracker pops + cheering noise swells
    const burstTimes = [0.15, 0.42, 0.72, 1.05, 1.4, 1.85, 2.2];
    for (const bt of burstTimes) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.28);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.07));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420 + Math.random() * 900, now + bt);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, now + bt);
      gain.gain.exponentialRampToValueAtTime(0.001, now + bt + 0.26);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now + bt);
    }

    // 3. Cheer/applause fanfare chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.18 + idx * 0.08);
      g.gain.setValueAtTime(0.001, now + 0.18 + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.08, now + 0.3 + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.8 + idx * 0.08);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + 0.18 + idx * 0.08);
      osc.stop(now + 2.0 + idx * 0.08);
    });
  } catch {
    // Browser blocked audio or unsupported
  }
}

function FireworksCanvas({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#A78BFA', '#22D3EE', '#FBBF24', '#F43F5E', '#34D399', '#FFFFFF'];
    const particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string; r: number }> = [];

    const spawnBurst = () => {
      const cx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
      const cy = Math.random() * canvas.height * 0.55 + canvas.height * 0.12;
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 36; i++) {
        const angle = (Math.PI * 2 * i) / 36 + Math.random() * 0.12;
        const speed = 2.2 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 1,
          color: Math.random() > 0.3 ? color : '#FDE047',
          r: 2 + Math.random() * 2.5,
        });
      }
    };

    spawnBurst();
    const timers = [
      window.setTimeout(spawnBurst, 250),
      window.setTimeout(spawnBurst, 550),
      window.setTimeout(spawnBurst, 900),
      window.setTimeout(spawnBurst, 1300),
      window.setTimeout(spawnBurst, 1700),
    ];

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= 0.015;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[95]" aria-hidden="true" />;
}

export function WelcomeCeremony({
  forceOpen,
  onComplete,
}: {
  forceOpen?: boolean;
  onComplete: () => void;
}) {
  const [stage, setStage] = useState<'typing' | 'ribbon' | 'celebrate'>('typing');
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (stage !== 'typing') return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setTyped(QUOTE_TEXT.slice(0, i));
      if (i >= QUOTE_TEXT.length) {
        window.clearInterval(timer);
      }
    }, 32);
    return () => window.clearInterval(timer);
  }, [stage]);

  const handleCutRibbon = () => {
    setStage('celebrate');
    playCelebrationAudio();
    window.setTimeout(() => {
      onComplete();
    }, 3200);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className={`fixed inset-0 z-[90] flex items-center justify-center overflow-hidden ${
        stage === 'celebrate'
          ? 'bg-[#070414]/55 backdrop-blur-[2px]'
          : 'bg-gradient-to-br from-[#070916] via-[#111536] to-[#0A0E24]'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 cosmic-grid opacity-45" aria-hidden="true" />
      <FireworksCanvas active={stage === 'celebrate'} />

      {/* Skip control */}
      <button
        type="button"
        onClick={onComplete}
        className="fixed top-5 right-5 z-[100] px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
      >
        Skip Intro
      </button>

      <AnimatePresence mode="wait">
        {stage === 'typing' && (
          <motion.div
            key="typing"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative z-10 max-w-3xl mx-auto px-6 text-center space-y-6 text-white"
          >
            <div className="inline-flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-600 inline-flex items-center justify-center shadow-[0_0_24px_rgba(124,58,237,0.7)]">
                <Code2 className="w-5 h-5 text-white" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight">DEVLEARN</span>
            </div>

            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Learn. Practice. Prove. Achieve.
            </p>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight min-h-[110px] sm:min-h-[140px]">
              &ldquo;{typed}
              <span className="inline-block w-0.5 h-8 sm:h-10 bg-cyan-300 ml-1 animate-pulse align-middle" />
              &rdquo;
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              DEVLEARN is your learning and career development platform, helping you master in-demand skills, follow structured career roadmaps, practice through assessments, and earn skill-based certificates.
            </p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setStage('ribbon')}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold text-white explore-cta cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Get Started</span>
            </motion.button>
          </motion.div>
        )}

        {stage === 'ribbon' && (
          <motion.div
            key="ribbon"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center"
          >
            <p className="text-sm sm:text-base font-semibold text-amber-200 mb-6 px-4">
              Click the ribbon to officially launch your <span className="text-white font-bold">DEVLEARN</span> journey!
            </p>

            {/* Horizontal Grand Opening Ribbon */}
            <button
              type="button"
              onClick={handleCutRibbon}
              aria-label="Cut the DEVLEARN launch ribbon"
              className="group relative w-full h-24 sm:h-28 flex items-center justify-center cursor-pointer focus:outline-none"
            >
              <div className="w-full h-14 sm:h-16 bg-gradient-to-r from-rose-700 via-rose-500 to-rose-700 shadow-[0_12px_40px_rgba(244,63,94,0.6)] border-y-2 border-amber-300 flex items-center justify-between px-8 overflow-hidden">
                <span className="text-xs sm:text-sm font-bold tracking-[0.25em] text-amber-100 uppercase opacity-80">
                  DEVLEARN LAUNCH
                </span>
                <span className="text-xs sm:text-sm font-bold tracking-[0.25em] text-amber-100 uppercase opacity-80">
                  START LEARNING
                </span>
              </div>

              {/* Center Bow + Scissors */}
              <motion.span
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
                className="absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 border-4 border-white shadow-[0_0_40px_rgba(251,191,36,0.9)] flex flex-col items-center justify-center text-[#1B0D44] group-hover:scale-110 transition-transform"
              >
                <Scissors className="w-8 h-8" />
                <span className="text-[10px] font-extrabold uppercase mt-0.5">Cut!</span>
              </motion.span>
            </button>

            <p className="text-xs text-slate-300 mt-6">
              {forceOpen ? 'Replay mode · ' : ''}Tap anywhere on the ribbon to cut &amp; celebrate
            </p>
          </motion.div>
        )}

        {stage === 'celebrate' && (
          <motion.div
            key="celebrate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden"
          >
            {/* Snapping Left & Right Ribbon Halves */}
            <motion.div
              initial={{ x: 0, rotate: 0, opacity: 1 }}
              animate={{ x: '-110%', rotate: -14, opacity: 0 }}
              transition={{ duration: 1.05, ease: 'easeIn' }}
              className="fixed left-0 top-1/2 -translate-y-1/2 w-1/2 h-16 bg-gradient-to-r from-rose-700 to-rose-500 border-y-2 border-amber-300"
            />
            <motion.div
              initial={{ x: 0, rotate: 0, opacity: 1 }}
              animate={{ x: '110%', rotate: 14, opacity: 0 }}
              transition={{ duration: 1.05, ease: 'easeIn' }}
              className="fixed right-0 top-1/2 -translate-y-1/2 w-1/2 h-16 bg-gradient-to-l from-rose-700 to-rose-500 border-y-2 border-amber-300"
            />

            {/* Rising Balloons */}
            {['#A78BFA', '#22D3EE', '#F43F5E', '#FBBF24', '#34D399', '#818CF8', '#FB7185'].map((color, idx) => (
              <motion.div
                key={idx}
                initial={{ y: '105vh', x: `${(idx - 3) * 14}vw`, opacity: 0.95 }}
                animate={{ y: '-25vh', rotate: idx % 2 === 0 ? 12 : -12, opacity: 1 }}
                transition={{ duration: 2.8 + (idx % 3) * 0.35, ease: 'easeOut' }}
                className="fixed bottom-0 pointer-events-none flex flex-col items-center"
              >
                <div
                  className="w-11 h-14 rounded-full shadow-lg border border-white/40"
                  style={{ backgroundColor: color }}
                />
                <div className="w-[1.5px] h-14 bg-white/60" />
              </motion.div>
            ))}

            {/* Twinkling Stars & Celebration Message */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="relative z-20 px-6 text-center space-y-3 text-white"
            >
              <div className="inline-flex items-center gap-2 text-amber-300 text-2xl sm:text-3xl font-bold">
                <Sparkles className="w-7 h-7 animate-spin" />
                <span>Welcome to DEVLEARN!</span>
                <Sparkles className="w-7 h-7 animate-spin" />
              </div>
              <p className="text-sm sm:text-lg text-slate-200 font-medium">
                Start learning today. Build the skills that shape your tomorrow.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
