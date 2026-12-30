import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import type { ArtworkEntry } from '../data/exhibition';
import { WINGS_META, type WingId } from '../data/wingsCatalog';
import {
  mountVirtualMuseum,
  type CameraPose,
  type MuseumController,
} from '../worlds/museumScene';

interface Museum3DViewProps {
  activeWing: WingId;
  wingArtworks: ArtworkEntry[];
  allArtworks: ArtworkEntry[];
  visitedIds: Set<string>;
  hasEntered: boolean;
  savedPose: CameraPose | null;
  onMuseumEntered: () => void;
  onSelectWing: (wing: WingId, spawnAtEnd?: boolean) => void;
  onEnterArtwork: (artwork: ArtworkEntry, returnPose: CameraPose) => void;
}

/**
 * First-Person 3D Virtual Museum Container (8-Wing Architecture · 365 Scenes).
 * Zero third-person character puppets, zero bottom quote bars.
 * Includes quick W1–W8 Wing Switcher and searchable Museum Codex showing FULL WORLD vs PLACEHOLDER status.
 */
export const Museum3DView: React.FC<Museum3DViewProps> = ({
  activeWing,
  wingArtworks,
  allArtworks,
  visitedIds,
  hasEntered,
  savedPose,
  onMuseumEntered,
  onSelectWing,
  onEnterArtwork,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<MuseumController | null>(null);
  const onEnterRef = useRef(onEnterArtwork);
  onEnterRef.current = onEnterArtwork;
  const onSwitchWingRef = useRef(onSelectWing);
  onSwitchWingRef.current = onSelectWing;

  const [welcomeOpen, setWelcomeOpen] = useState(!hasEntered);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [nearArtwork, setNearArtwork] = useState<ArtworkEntry | null>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexWing, setCodexWing] = useState<WingId>(activeWing);
  const [codexQuery, setCodexQuery] = useState('');
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [hintVisible, setHintVisible] = useState(hasEntered);

  // Mobile virtual touch joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const wingMeta = useMemo(
    () => WINGS_META.find((w) => w.id === activeWing) ?? WINGS_META[0],
    [activeWing]
  );

  useEffect(() => {
    setCodexWing(activeWing);
    setNearArtwork(null);
  }, [activeWing]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => {
      setIsTouchDevice(mq.matches || navigator.maxTouchPoints > 0);
    };
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (!hasEntered) return;
    setHintVisible(true);
    const t = window.setTimeout(() => setHintVisible(false), 6500);
    return () => window.clearTimeout(t);
  }, [hasEntered, activeWing]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let ctrl: MuseumController | null = null;
    try {
      ctrl = mountVirtualMuseum(
        container,
        wingMeta,
        wingArtworks,
        visitedIds,
        savedPose,
        hasEntered,
        {
          onPointerLockChange: (locked) => setPointerLocked(locked),
          onNearArtworkChange: (aw) => setNearArtwork(aw),
          onEnterArtwork: (aw, pose) => onEnterRef.current(aw, pose),
          onSwitchWing: (targetWing, spawnAtEnd) =>
            onSwitchWingRef.current(targetWing, spawnAtEnd),
        }
      );
    } catch {
      return;
    }

    controllerRef.current = ctrl;

    const canvas = container.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
    };
    canvas?.addEventListener('webglcontextlost', onLost);

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      ctrl?.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWing, wingArtworks, visitedIds]);

  const handleEnterMuseum = () => {
    setWelcomeOpen(false);
    setHintVisible(true);
    onMuseumEntered();
    controllerRef.current?.startWalk();
    window.setTimeout(() => setHintVisible(false), 6500);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxR = rect.width * 0.36;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    controllerRef.current?.setMoveInput(dx / maxR, -dy / maxR);
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    controllerRef.current?.setMoveInput(0, 0);
  };

  const codexItems = useMemo(() => {
    const q = codexQuery.trim().toLowerCase();
    return allArtworks.filter((a) => {
      if (!q && a.wing !== codexWing) return false;
      if (!q) return true;
      return (
        a.displayName.toLowerCase().includes(q) ||
        a.interactionDesc.toLowerCase().includes(q) ||
        a.museumCard.toLowerCase().includes(q) ||
        String(a.index) === q
      );
    });
  }, [allArtworks, codexQuery, codexWing]);

  const controlHint = isTouchDevice
    ? 'Drag to look · Left pad to walk · Tap a portrait'
    : 'Click to look · WASD / Shift to sprint · Click or walk near any portrait';

  return (
    <div className="relative w-full h-full bg-[#060913] text-[#f4f1ec] overflow-hidden select-none">
      {/* Real 3D first-person museum canvas */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-pointer touch-none"
      />

      {/* Welcome Screen Overlay over live drifting 3D Lobby */}
      {welcomeOpen && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black/58 px-6 text-center transition-opacity duration-700">
          <div className="flex flex-col items-center gap-3 max-w-xl">
            <span
              className="text-xs tracking-[0.28em] uppercase text-[#d8b768]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              WAVE MUSEUM IN 3D · 8 WINGS
            </span>
            <h1
              className="text-4xl sm:text-5xl font-light tracking-[0.04em] text-[#f7f4ee] leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              WELCOME TO WAVE LORD&apos;S MUSEUM
            </h1>
            <p className="text-sm sm:text-base text-[#d2cbc0] tracking-[0.02em]">
              Walk in. Explore all 8 wings. Choose a portrait. Step inside.
            </p>
          </div>

          <button
            type="button"
            onClick={handleEnterMuseum}
            className="min-h-[48px] px-9 text-xs font-medium tracking-[0.22em] uppercase border border-[#c9a350] bg-[#141315] text-[#f6f1e6] hover:bg-[#c9a350] hover:text-[#111012] transition-colors cursor-pointer"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            ENTER MUSEUM
          </button>
        </div>
      )}

      {/* Subtle center reticle dot while desktop PointerLock is engaged */}
      {!welcomeOpen && pointerLocked && !codexOpen && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-white/65 ring-1 ring-black/60" />
        </div>
      )}

      {/* Top gallery navigation & Wing Switcher */}
      {!welcomeOpen && (
        <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
          <div className="flex flex-col items-start gap-1">
            <span
              className="text-xs tracking-[0.2em] uppercase text-[#e6c87a]"
              style={{
                fontFamily: 'var(--font-mono)',
                textShadow: '0 1px 6px rgba(0,0,0,0.9)',
              }}
            >
              {wingMeta.label} · {wingMeta.rangeLabel}
            </span>
            <span
              className={`text-[11px] tracking-[0.04em] text-white/75 transition-opacity duration-700 ${
                hintVisible ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
            >
              {controlHint}
            </span>
          </div>

          {/* Wing 1..8 Quick Jumper + Museum Codex button */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <div className="flex items-center border border-white/20 bg-black/75 p-0.5">
              {WINGS_META.map((w) => {
                const active = w.id === activeWing;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWing(w.id, false)}
                    title={`${w.label} (${w.rangeLabel})`}
                    className={`min-h-[44px] min-w-[34px] px-2 text-[10px] tracking-[0.08em] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#c9a350] text-black font-bold'
                        : w.comingSoon
                        ? 'text-white/40 hover:text-white/80'
                        : 'text-white/80 hover:bg-white/15'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    W{w.id}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCodexOpen(true)}
              className="flex items-center gap-1.5 min-h-[44px] px-3 text-[11px] tracking-[0.12em] uppercase border border-[#c9a350]/65 bg-black/80 text-[#f5ecd7] hover:bg-[#c9a350] hover:text-black transition-colors cursor-pointer"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CODEX ({visitedIds.size}/200)</span>
            </button>
          </div>
        </header>
      )}

      {/* Proximity illuminated portrait card */}
      {!welcomeOpen && !codexOpen && nearArtwork && (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex flex-col items-center gap-2 max-w-md w-full border border-[#c9a350]/75 bg-[#0e0e11]/92 px-6 py-4 text-center">
            <div className="flex items-center gap-2 text-[10px] tracking-[0.16em]" style={{ fontFamily: 'var(--font-mono)' }}>
              <span className="text-[#c9a350]">SCENE #{String(nearArtwork.index).padStart(3, '0')}</span>
              <span>·</span>
              <span
                className={
                  nearArtwork.worldStatus === 'FULL WORLD'
                    ? 'text-emerald-300'
                    : nearArtwork.worldStatus === 'PLACEHOLDER - TO BE UPGRADED'
                    ? 'text-sky-300'
                    : 'text-zinc-400'
                }
              >
                {nearArtwork.worldStatus}
              </span>
            </div>
            <div
              className="text-xl font-medium tracking-[0.03em] text-[#f7f3eb]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {nearArtwork.displayName}
            </div>
            <p className="text-xs text-[#cfc8bc] italic">{nearArtwork.museumCard}</p>
            {nearArtwork.worldStatus !== 'COMING SOON' && (
              <button
                type="button"
                onClick={() => controllerRef.current?.enterArtwork(nearArtwork)}
                className="mt-1 min-h-[44px] px-5 text-[11px] font-medium tracking-[0.18em] uppercase bg-[#c9a350] text-[#111012] hover:bg-[#f0d48a] transition-colors cursor-pointer"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                ENTER WORLD
              </button>
            )}
          </div>
        </div>
      )}

      {/* Searchable Wing-Tabbed Museum Codex Modal */}
      {codexOpen && (
        <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[86vh] border border-[#c9a350]/50 bg-[#101014] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
              <div>
                <h2
                  className="text-xl tracking-[0.06em] text-[#f5ecd7]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  WAVE MUSEUM CODEX · 365 SCENES
                </h2>
                <p className="text-[11px] text-white/60" style={{ fontFamily: 'var(--font-mono)' }}>
                  WING 1 (50 FULL) · WING 2 (6 FULL + 44 UNIQUE PLACEHOLDERS) · WINGS 3–4 (PLACEHOLDERS) · WINGS 5–8 (EMPTY FRAMES)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCodexOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-white/20 text-white/80 hover:bg-white hover:text-black cursor-pointer"
                aria-label="Close Codex"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-white/10 bg-black/40">
              <div className="flex flex-wrap gap-1">
                {WINGS_META.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setCodexWing(w.id)}
                    className={`min-h-[44px] px-2.5 text-[11px] tracking-[0.08em] border cursor-pointer ${
                      codexWing === w.id
                        ? 'border-[#c9a350] bg-[#c9a350] text-black font-bold'
                        : 'border-white/15 text-white/75 hover:border-white/40'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {w.label} ({w.rangeLabel})
                  </button>
                ))}
              </div>
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  value={codexQuery}
                  onChange={(e) => setCodexQuery(e.target.value)}
                  placeholder="Search title, interaction, or #..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-black/60 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:border-[#c9a350]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {codexItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-white/12 bg-white/[0.03] p-3.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px]" style={{ fontFamily: 'var(--font-mono)' }}>
                      <span className="text-[#c9a350]">
                        WING {item.wing} · #{String(item.index).padStart(3, '0')}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 border ${
                          item.worldStatus === 'FULL WORLD'
                            ? 'border-emerald-400/50 text-emerald-300 bg-emerald-950/40'
                            : item.worldStatus === 'PLACEHOLDER - TO BE UPGRADED'
                            ? 'border-sky-400/50 text-sky-300 bg-sky-950/40'
                            : 'border-zinc-500/40 text-zinc-400'
                        }`}
                      >
                        {item.worldStatus}
                      </span>
                    </div>
                    <div
                      className="text-base font-medium text-white mt-1"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {item.displayName}
                    </div>
                    <div className="text-[11px] text-white/60 mt-0.5">
                      {item.interactionDesc}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setCodexOpen(false);
                        onSelectWing(item.wing, false);
                      }}
                      className="min-h-[44px] px-2 text-[10px] tracking-[0.1em] uppercase text-white/65 hover:text-white cursor-pointer"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      VISIT WING {item.wing}
                    </button>
                    {item.worldStatus !== 'COMING SOON' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCodexOpen(false);
                          onEnterArtwork(
                            item,
                            controllerRef.current?.getPose() ?? {
                              x: 0,
                              y: 1.72,
                              z: 4.5,
                              yaw: 0,
                              pitch: 0.02,
                            }
                          );
                        }}
                        className="min-h-[44px] px-3 text-[10px] tracking-[0.14em] uppercase bg-[#c9a350] text-black font-bold hover:bg-[#f0d48a] cursor-pointer"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        STEP INSIDE
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile touch joystick */}
      {!welcomeOpen && !codexOpen && isTouchDevice && (
        <div
          ref={joyBaseRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            joyPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetJoystick();
          }}
          onPointerCancel={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetJoystick();
          }}
          role="application"
          aria-label="Movement joystick"
          className="absolute bottom-6 left-6 z-20 w-24 h-24 rounded-full border border-white/25 bg-black/45 flex items-center justify-center touch-none select-none"
        >
          <div
            className="w-10 h-10 rounded-full border border-[#c9a350]/70 bg-white/15 pointer-events-none"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>
      )}
    </div>
  );
};
