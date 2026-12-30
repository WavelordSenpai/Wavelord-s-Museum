import React, { useEffect, useRef, useState } from 'react';
import { WorldShell } from './WorldShell';
import { playPawSlap, playSlurpBubble, playCorrectRiddle } from '../audio';

interface WorldProps {
  onLeave: () => void;
}

const PANELS = [
  {
    idx: 1,
    line: 'You want some boba tea my brubba?',
    sub: 'Hold to take a polite sip',
    cupAnimal: 'bear' as const,
    targetMin: 0.45,
    targetMax: 0.8,
    fillSpeed: 0.55,
  },
  {
    idx: 2,
    line: 'Si, I shall indeed partake of your oats sire',
    sub: 'Keep sipping — watch the eyebrows',
    cupAnimal: 'bear' as const,
    targetMin: 0.52,
    targetMax: 0.82,
    fillSpeed: 0.68,
  },
  {
    idx: 3,
    line: 'Ayo... wait bruv stop! Dagga Mi say!',
    sub: 'Cup face switched to cat — release fast!',
    cupAnimal: 'cat' as const,
    targetMin: 0.58,
    targetMax: 0.83,
    fillSpeed: 0.82,
  },
  {
    idx: 4,
    line: 'Path is Not path. This road leads to cornflakes.',
    sub: 'Final sip! Beat the paw slap!',
    cupAnimal: 'cat' as const,
    targetMin: 0.65,
    targetMax: 0.86,
    fillSpeed: 0.94,
  },
];

/**
 * Boba_Cornflakes — 4-panel hold-to-slurp monochrome comic game.
 * Bear cup face in panels 1–2, cat cup face in panels 3–4.
 * Release in the target zone to turn the comic speech bubble into a stepping stone;
 * over-slurp and get a screen-shaking paw slap!
 */
export const BobaCornflakesWorld: React.FC<WorldProps> = ({ onLeave }) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const [slapped, setSlapped] = useState(false);
  const [won, setWon] = useState(false);
  const [bubbleMsg, setBubbleMsg] = useState('');
  const [pearls, setPearls] = useState<Array<{ id: number; y: number; x: number }>>([]);
  const holdRef = useRef(false);
  const levelRef = useRef(0);
  const panelIdxRef = useRef(0);
  const slappedRef = useRef(false);
  const wonRef = useRef(false);
  const nextBubbleSound = useRef(0);
  const pearlId = useRef(0);

  panelIdxRef.current = panelIdx;
  slappedRef.current = slapped;
  wonRef.current = won;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = PANELS[panelIdxRef.current];

      if (holdRef.current && !slappedRef.current && !wonRef.current) {
        levelRef.current = Math.min(1, levelRef.current + dt * p.fillSpeed);
        setLevel(levelRef.current);

        if (now > nextBubbleSound.current) {
          playSlurpBubble();
          nextBubbleSound.current = now + Math.max(95, 220 - levelRef.current * 110);
          pearlId.current += 1;
          const id = pearlId.current;
          setPearls((prev) => [
            ...prev.slice(-10),
            { id, y: 100, x: 46 + (Math.random() - 0.5) * 8 },
          ]);
        }

        if (levelRef.current >= 1) {
          // PAW SLAP!
          holdRef.current = false;
          setHolding(false);
          setSlapped(true);
          playPawSlap();
          setBubbleMsg('SLAP! Too much oats!');
          window.setTimeout(() => {
            levelRef.current = 0;
            setLevel(0);
            setSlapped(false);
            setBubbleMsg('');
          }, 1150);
        }
      } else if (!slappedRef.current && !wonRef.current && levelRef.current > 0) {
        levelRef.current = Math.max(0, levelRef.current - dt * 0.25);
        setLevel(levelRef.current);
      }

      setPearls((prev) =>
        prev
          .map((pr) => ({ ...pr, y: pr.y - dt * (holdRef.current ? 160 : 50) }))
          .filter((pr) => pr.y > -10)
      );

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const startHold = () => {
    if (slapped || won) return;
    holdRef.current = true;
    setHolding(true);
    setBubbleMsg('');
  };

  const endHold = () => {
    if (!holdRef.current || slapped || won) return;
    holdRef.current = false;
    setHolding(false);
    const p = PANELS[panelIdx];
    const lv = levelRef.current;

    if (lv >= p.targetMin && lv <= p.targetMax) {
      playCorrectRiddle();
      if (panelIdx < PANELS.length - 1) {
        setBubbleMsg('Neba! Nice sip!');
        window.setTimeout(() => {
          levelRef.current = 0;
          setLevel(0);
          setPanelIdx((prev) => prev + 1);
          setBubbleMsg('');
        }, 620);
      } else {
        setWon(true);
        setBubbleMsg('All 4 panels survived!');
      }
    } else if (lv > 0.08 && lv < p.targetMin) {
      setBubbleMsg('Tiny sip — hold a bit longer!');
    }
  };

  const restart = () => {
    levelRef.current = 0;
    setPanelIdx(0);
    setLevel(0);
    setSlapped(false);
    setWon(false);
    setBubbleMsg('');
    setPearls([]);
  };

  const panel = PANELS[panelIdx];
  const anger = Math.min(1, Math.max(0, (level - 0.2) / 0.78));
  const eyebrowTilt = anger * 28;
  const inSweetSpot = level >= panel.targetMin && level <= panel.targetMax;

  return (
    <WorldShell
      onLeave={onLeave}
      dark={false}
      hud={
        <div
          className="px-3 py-1.5 border border-black/25 bg-white/90 text-xs font-medium tracking-wider"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          PANEL {panel.idx} / 4
        </div>
      }
    >
      <div
        className={`w-full h-full flex flex-col items-center justify-center px-4 py-16 transition-transform ${
          slapped ? 'animate-bounce' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 35%, #ffffff 0%, #f1efe9 75%, #e5e1d8 100%)',
        }}
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerCancel={endHold}
        onPointerLeave={endHold}
      >
        {/* Hand-inked comic panel frame */}
        <div
          className={`relative w-full max-w-xl bg-white border-[4px] border-black p-6 shadow-[10px_10px_0px_#141414] transition-transform duration-100 ${
            slapped ? 'rotate-[-3deg] scale-[1.03]' : ''
          }`}
          style={{ fontFamily: '"Comic Sans MS", "Chalkboard SE", cursive, sans-serif' }}
        >
          {/* Speech bubble */}
          <div className="mb-4 inline-block max-w-full border-[3px] border-black rounded-2xl bg-white px-4 py-2 text-base sm:text-lg font-bold text-black">
            &ldquo;{panel.line}&rdquo;
          </div>

          {/* Scene SVG: Two rodent friends + Boba cup (bear -> cat!) */}
          <div className="relative h-64 w-full border-[2.5px] border-black bg-[#fafaf8] overflow-hidden">
            {/* Floating tapioca pearls flying up straw */}
            {pearls.map((pr) => (
              <div
                key={pr.id}
                className="absolute w-3.5 h-3.5 rounded-full bg-black"
                style={{ left: `${pr.x}%`, top: `${pr.y}%`, transform: 'translate(-50%, -50%)' }}
              />
            ))}

            <svg viewBox="0 0 480 220" className="w-full h-full">
              {/* Tabletop line */}
              <line x1="0" y1="185" x2="480" y2="185" stroke="#000" strokeWidth="3.5" />

              {/* Left friend (gets angrier!) */}
              <g transform={`translate(95, 118) scale(${1 + anger * 0.08})`}>
                {/* Body */}
                <ellipse cx="0" cy="42" rx="44" ry="42" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                {/* Ears */}
                <circle cx="-26" cy="-16" r="13" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                <circle cx="26" cy="-16" r="13" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                {/* Head */}
                <circle cx="0" cy="8" r="32" fill="#f3f1ec" stroke="#000" strokeWidth="3.5" />
                {/* Angry eyebrows */}
                <line
                  x1="-20"
                  y1={-4 + anger * 5}
                  x2="-4"
                  y2={-4 - anger * 2}
                  stroke="#000"
                  strokeWidth="4"
                  transform={`rotate(${eyebrowTilt} -12 -2)`}
                />
                <line
                  x1="4"
                  y1={-4 - anger * 2}
                  x2="20"
                  y2={-4 + anger * 5}
                  stroke="#000"
                  strokeWidth="4"
                  transform={`rotate(${-eyebrowTilt} 12 -2)`}
                />
                {/* Eyes */}
                <circle cx="-11" cy="6" r="3.5" fill="#000" />
                <circle cx="11" cy="6" r="3.5" fill="#000" />
                {/* Whiskers */}
                <line x1="-22" y1="16" x2="-42" y2="14" stroke="#000" strokeWidth="2" />
                <line x1="-22" y1="21" x2="-42" y2="25" stroke="#000" strokeWidth="2" />
                <line x1="22" y1="16" x2="42" y2="14" stroke="#000" strokeWidth="2" />
                <line x1="22" y1="21" x2="42" y2="25" stroke="#000" strokeWidth="2" />
                {/* Snout / mouth */}
                <path
                  d={anger > 0.5 ? 'M -10 26 Q 0 18 10 26' : 'M -8 23 Q 0 28 8 23'}
                  fill="none"
                  stroke="#000"
                  strokeWidth="2.8"
                />
                {/* Slapping paw animation */}
                {slapped && (
                  <g transform="translate(88, -14) rotate(22)">
                    <ellipse cx="0" cy="0" rx="28" ry="20" fill="#fff" stroke="#000" strokeWidth="4" />
                    <circle cx="-10" cy="-6" r="4" fill="#000" />
                    <circle cx="0" cy="-8" r="4" fill="#000" />
                    <circle cx="10" cy="-6" r="4" fill="#000" />
                    <text x="-38" y="-30" fontSize="22" fontWeight="bold" fill="#000">
                      PAW!
                    </text>
                  </g>
                )}
              </g>

              {/* Boba cup in the middle — BEAR face (panels 1–2), CAT face (panels 3–4)! */}
              <g transform="translate(240, 128)">
                {/* Straw */}
                <line x1="0" y1="-88" x2="0" y2="54" stroke="#000" strokeWidth="8" />
                <line x1="0" y1="-88" x2="0" y2="54" stroke="#fff" strokeWidth="4" />
                {/* Cup body */}
                <polygon
                  points="-34,-28 34,-28 24,56 -24,56"
                  fill="#ffffff"
                  stroke="#000"
                  strokeWidth="3.5"
                />
                {/* Liquid remaining */}
                <clipPath id="bobaCupClip">
                  <polygon points="-32,-26 32,-26 22,54 -22,54" />
                </clipPath>
                <rect
                  x="-35"
                  y={-26 + level * 76}
                  width="70"
                  height="90"
                  fill="#b8b3aa"
                  clipPath="url(#bobaCupClip)"
                />
                {/* Tapioca pearls at bottom */}
                {[-14, -5, 4, 13, -9, 0, 9].map((px, i) => (
                  <circle key={i} cx={px} cy={46 - (i > 3 ? 8 : 0)} r="4.2" fill="#000" />
                ))}
                {/* Dome lid */}
                <path d="M -36 -28 Q 0 -64 36 -28 Z" fill="rgba(255,255,255,0.65)" stroke="#000" strokeWidth="3.5" />
                {/* Cup face: BEAR vs CAT */}
                {panel.cupAnimal === 'bear' ? (
                  <g transform="translate(0, 6)">
                    <circle cx="-11" cy="-14" r="5" fill="#fff" stroke="#000" strokeWidth="2.5" />
                    <circle cx="11" cy="-14" r="5" fill="#fff" stroke="#000" strokeWidth="2.5" />
                    <circle cx="0" cy="-2" r="14" fill="#fff" stroke="#000" strokeWidth="2.5" />
                    <circle cx="-5" cy="-5" r="1.8" fill="#000" />
                    <circle cx="5" cy="-5" r="1.8" fill="#000" />
                    <ellipse cx="0" cy="2" rx="4.5" ry="3" fill="#000" />
                  </g>
                ) : (
                  <g transform="translate(0, 6)">
                    <polygon points="-14,-10 -10,-22 -3,-12" fill="#fff" stroke="#000" strokeWidth="2.4" />
                    <polygon points="14,-10 10,-22 3,-12" fill="#fff" stroke="#000" strokeWidth="2.4" />
                    <circle cx="0" cy="-2" r="13" fill="#fff" stroke="#000" strokeWidth="2.5" />
                    <circle cx="-5" cy="-4" r="1.8" fill="#000" />
                    <circle cx="5" cy="-4" r="1.8" fill="#000" />
                    <line x1="-18" y1="-2" x2="-9" y2="-1" stroke="#000" strokeWidth="1.8" />
                    <line x1="18" y1="-2" x2="9" y2="-1" stroke="#000" strokeWidth="1.8" />
                    <path d="M -4 3 Q 0 6 4 3" fill="none" stroke="#000" strokeWidth="2" />
                  </g>
                )}
              </g>

              {/* Right friend (you, slurping!) */}
              <g transform={`translate(382, 118) ${holding ? 'translate(-12, 4)' : ''}`}>
                <ellipse cx="0" cy="42" rx="42" ry="42" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                <circle cx="-24" cy="-16" r="12" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                <circle cx="24" cy="-16" r="12" fill="#e8e5df" stroke="#000" strokeWidth="3.5" />
                <circle cx="0" cy="8" r="30" fill="#f3f1ec" stroke="#000" strokeWidth="3.5" />
                <circle cx="-10" cy="4" r="3.5" fill="#000" />
                <circle cx="10" cy="4" r="3.5" fill="#000" />
                <ellipse cx="-6" cy="20" rx={holding ? 6 : 4} ry={holding ? 7 : 3} fill="#000" />
              </g>
            </svg>

            {bubbleMsg && (
              <div className="absolute inset-x-0 top-3 flex justify-center">
                <span className="border-[3px] border-black bg-white px-4 py-1 text-sm font-bold text-black shadow-[4px_4px_0_#000]">
                  {bubbleMsg}
                </span>
              </div>
            )}
          </div>

          {/* Slurp meter with sweet spot zone */}
          <div className="mt-5">
            <div className="flex justify-between text-xs font-bold text-black mb-1.5 uppercase tracking-wider">
              <span>Slurp level</span>
              <span>{inSweetSpot ? 'RELEASE NOW!' : panel.sub}</span>
            </div>
            <div className="relative h-7 w-full border-[3px] border-black bg-[#ece9e1] overflow-hidden">
              {/* Target sweet spot band */}
              <div
                className="absolute top-0 bottom-0 bg-emerald-300/80 border-x-2 border-black"
                style={{
                  left: `${panel.targetMin * 100}%`,
                  width: `${(panel.targetMax - panel.targetMin) * 100}%`,
                }}
              />
              {/* Fill bar */}
              <div
                className={`absolute top-0 bottom-0 left-0 transition-[background-color] ${
                  level > panel.targetMax
                    ? 'bg-red-600'
                    : inSweetSpot
                    ? 'bg-emerald-600'
                    : 'bg-black'
                }`}
                style={{ width: `${level * 100}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            {won ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  restart();
                }}
                className="min-h-[44px] px-7 border-[3px] border-black bg-black text-white font-bold uppercase tracking-wider hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                Play Again
              </button>
            ) : (
              <div className="px-5 py-2 border-[2.5px] border-dashed border-black text-xs sm:text-sm font-bold uppercase tracking-wider text-black">
                {holding ? 'SLURPING... RELEASE IN GREEN!' : 'HOLD ANYWHERE TO SLURP BOBA'}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorldShell>
  );
};
