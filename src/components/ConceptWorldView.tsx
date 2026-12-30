import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ArtworkEntry } from '../data/exhibition';
import {
  mountWanderingSpecterWorld,
  type WorldController,
} from '../worlds/wanderingSpecterWorld';
import { ReactivePoetryOverlay } from './ReactivePoetryOverlay';
import { SurfGame2D } from './SurfGame2D';
import { GuitarHeroStage } from './GuitarHeroStage';
import { BobaCornflakesWorld } from '../worlds/new/BobaCornflakesWorld';
import {
  BambooMoonWorld,
  CandlelitLadyWorld,
  AlchemicalMusicianWorld,
  CelestialCartographerWorld,
} from '../worlds/new/FlagshipWorldsA';
import {
  CreatorCaptivusWorld,
  AngelicDemonicWorld,
  ChironSphinxWorld,
  TwilightDesertWorld,
} from '../worlds/new/FlagshipWorldsB';
import {
  BalanceSinghWorld,
  AbsolutelyDotishWorld,
  PopeAmusedWorld,
  DohPlayMadWorld,
  CartoonPplWorld,
  Cartoon2World,
} from '../worlds/new/ComedyWorldsA';
import {
  Cartoon3World,
  ChivalryHandsWorld,
  PowerBeamWorld,
  BalloonDoodleWorld,
  ThoughtSorterWorld,
} from '../worlds/new/ComedyWorldsB';

import {
  FlowingViolinistWorld,
  FlowingDancerWorld,
  OctoChessWorld,
  SeaHorseyKnightWorld,
  DragonFlowWorld,
  FlowingSurferWorld,
  WaveFlowSurferWorld,
  TribalEchidnaWorld,
  SnakeCharmerWorld,
  WeepingWomanWorld,
  SamuraiWavelordWorld,
  MeditativeWarriorWorld,
  ReaperFlowStateWorld,
  PerpetuaWorld,
} from '../worlds/new/Wing1FlowWorlds';
import {
  DrunkCatWorld,
  ExpectMyPetroleumWorld,
  GreatJobBruvWorld,
  BloodMoonWolfWorld,
  HuggieWuggieWorld,
  DwBruvWorld,
  EscIslandWorld,
  GotYuhBackWorld,
  SunsetCoveWorld,
  DanceFloorBounceWorld,
} from '../worlds/new/Batch3WorldsA';
import {
  GirlByMountainWorld,
  GreatMourningWorld,
  FacialExpressionsWorld,
  SeveralQuestionsWorld,
  HexagonalFunWorld,
  MoonlitFishingWorld,
  CapybaraKnightWorld,
  GoldenCrossWardWorld,
  ProblematicSolutionWorld,
} from '../worlds/new/Batch3WorldsB';
import { UniquePlaceholderWorld } from '../worlds/new/UniquePlaceholderWorld';

interface ConceptWorldViewProps {
  artwork: ArtworkEntry;
  onLeave: () => void;
}

const WORLD_COMPONENTS: Partial<
  Record<NonNullable<ArtworkEntry['testWorldKey']>, React.FC<{ onLeave: () => void }>>
> = {
  wave_surfer: SurfGame2D,
  wavelord_guitar_flow: GuitarHeroStage,
  flowing_violinist: FlowingViolinistWorld,
  flowing_dancer: FlowingDancerWorld,
  octo_chess: OctoChessWorld,
  sea_horsey_knight: SeaHorseyKnightWorld,
  dragon_flow: DragonFlowWorld,
  flowing_surfer: FlowingSurferWorld,
  wave_flow_surfer: WaveFlowSurferWorld,
  tribal_echidna: TribalEchidnaWorld,
  snake_charmer_woman: SnakeCharmerWorld,
  weeping_woman: WeepingWomanWorld,
  samurai_wavelord: SamuraiWavelordWorld,
  meditative_warrior: MeditativeWarriorWorld,
  reaper_flow_state: ReaperFlowStateWorld,
  perpetua: PerpetuaWorld,
  boba_cornflakes: BobaCornflakesWorld,
  bamboo_final_scene: BambooMoonWorld,
  candlelit_lady: CandlelitLadyWorld,
  alchemical_musician: AlchemicalMusicianWorld,
  celestial_cartographer: CelestialCartographerWorld,
  creator_captivus: CreatorCaptivusWorld,
  angelic_demonic: AngelicDemonicWorld,
  chiron_sphinx: ChironSphinxWorld,
  dedsert_2: TwilightDesertWorld,
  balance_singh: BalanceSinghWorld,
  absolutely_dotish: AbsolutelyDotishWorld,
  pope_amused: PopeAmusedWorld,
  doh_play_mad: DohPlayMadWorld,
  cartoon_ppl: CartoonPplWorld,
  cartoon_2: Cartoon2World,
  cartoon_3: Cartoon3World,
  chivalry_hands: ChivalryHandsWorld,
  power_beam: PowerBeamWorld,
  balloon_doodle: BalloonDoodleWorld,
  thought_sorter: ThoughtSorterWorld,
  // 19 Brand-New Batch 3 Worlds (#38–#56)
  drunk_cat: DrunkCatWorld,
  expect_my_petroleum: ExpectMyPetroleumWorld,
  great_job_bruv: GreatJobBruvWorld,
  blood_moon_wolf: BloodMoonWolfWorld,
  huggie_wuggie: HuggieWuggieWorld,
  dw_bruv: DwBruvWorld,
  esc_island: EscIslandWorld,
  got_yuh_back: GotYuhBackWorld,
  sunset_cove: SunsetCoveWorld,
  dance_floor_bounce: DanceFloorBounceWorld,
  girl_by_mountain: GirlByMountainWorld,
  great_mourning: GreatMourningWorld,
  facial_expressions: FacialExpressionsWorld,
  several_questions: SeveralQuestionsWorld,
  hexagonal_fun: HexagonalFunWorld,
  moonlit_fishing: MoonlitFishingWorld,
  capybara_knight: CapybaraKnightWorld,
  golden_cross_ward: GoldenCrossWardWorld,
  problematic_solution: ProblematicSolutionWorld,
};

/**
 * Clean, unobstructed world router connecting every playable portrait in Wings 1–4
 * directly to its own unique interactive experience or bespoke placeholder.
 */
export const ConceptWorldView: React.FC<ConceptWorldViewProps> = ({
  artwork,
  onLeave,
}) => {
  if (artwork.testWorldKey && artwork.testWorldKey !== 'wandering_specter') {
    const WorldComponent = WORLD_COMPONENTS[artwork.testWorldKey];
    if (WorldComponent) {
      return <WorldComponent onLeave={onLeave} />;
    }
  }

  if (artwork.placeholderMechanic || artwork.worldStatus === 'PLACEHOLDER - TO BE UPGRADED') {
    return <UniquePlaceholderWorld artwork={artwork} onLeave={onLeave} />;
  }

  return <SpecterDarkForestView artwork={artwork} onLeave={onLeave} />;
};

const SpecterDarkForestView: React.FC<ConceptWorldViewProps> = ({
  artwork,
  onLeave,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<WorldController | null>(null);
  const pointerLockedRef = useRef(false);
  const noteOpenRef = useRef(false);
  const onLeaveRef = useRef(onLeave);
  onLeaveRef.current = onLeave;

  const [contextLost, setContextLost] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);

  const [storyWord, setStoryWord] = useState('');
  const [storyVisible, setStoryVisible] = useState(false);
  const storyTimerRef = useRef<number | null>(null);

  const [actionPrompt, setActionPrompt] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [blackout, setBlackout] = useState(false);

  // Mobile virtual touch joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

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
    setHintVisible(true);
    setNoteOpen(false);
    noteOpenRef.current = false;
    setActionPrompt('');
    setBlackout(false);
    setJoyKnob({ x: 0, y: 0 });
    const hTimer = window.setTimeout(() => setHintVisible(false), 6000);
    return () => {
      window.clearTimeout(hTimer);
      if (storyTimerRef.current) window.clearTimeout(storyTimerRef.current);
    };
  }, [artwork.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const showFloatingStory = (text: string) => {
      setStoryWord(text);
      setStoryVisible(true);
      if (storyTimerRef.current) window.clearTimeout(storyTimerRef.current);
      storyTimerRef.current = window.setTimeout(() => {
        setStoryVisible(false);
      }, 3100);
    };

    let ctrl: WorldController | null = null;
    try {
      ctrl = mountWanderingSpecterWorld(container, {
        onPointerLockChange: (locked) => {
          pointerLockedRef.current = locked;
          setPointerLocked(locked);
        },
        onStoryWord: showFloatingStory,
        onPromptChange: (prompt) => setActionPrompt(prompt),
        onOpenNote: () => {
          noteOpenRef.current = true;
          setNoteOpen(true);
          ctrl?.pauseLook?.(true);
        },
        onBlackout: (black) => setBlackout(black),
        onKickOut: () => onLeaveRef.current(),
      });
    } catch {
      setContextLost(true);
      return;
    }

    controllerRef.current = ctrl;

    const canvas = container.querySelector('canvas');
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas?.addEventListener('webglcontextlost', onLost);
    canvas?.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', onLost);
      canvas?.removeEventListener('webglcontextrestored', onRestored);
      ctrl?.dispose();
      controllerRef.current = null;
    };
  }, [artwork.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (noteOpenRef.current) return;
        if (pointerLockedRef.current || document.pointerLockElement) return;
        onLeave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLeave]);

  const handlePoetryComplete = () => {
    noteOpenRef.current = false;
    setNoteOpen(false);
    controllerRef.current?.pauseLook?.(false);
    controllerRef.current?.completeNoteSequence?.();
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
    controllerRef.current?.setMoveInput?.(dx / maxR, -dy / maxR);
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    controllerRef.current?.setMoveInput?.(0, 0);
  };

  const controlHint = isTouchDevice
    ? 'Drag to look · Left pad to glide forward'
    : 'Click to look · WASD / Shift to glide · Lamp follows look';

  const promptInteractive =
    actionPrompt === 'TAP TO OPEN DOOR' || actionPrompt === 'TAP TO OPEN LETTER';

  return (
    <div className="relative w-full h-full bg-[#010102] text-[#f4f1ec] overflow-hidden zoom-enter">
      {/* Pitch-dark 3D forest viewport */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-pointer touch-none"
      />

      {/* Subtle center reticle dot while desktop PointerLock is engaged */}
      {pointerLocked && !noteOpen && !blackout && (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-white/60 ring-1 ring-black/70" />
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#050506] text-sm text-[#e8e3dc]">
          3D view paused — restoring display…
        </div>
      )}

      {/* Minimal top-edge controls only (NO bottom bar, NO quote box) */}
      <header className="relative z-20 flex items-start justify-between gap-4 px-4 pt-4 pointer-events-none">
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={onLeave}
            className="pointer-events-auto flex items-center gap-1.5 min-h-[44px] px-3.5 text-[11px] font-medium tracking-[0.08em] bg-black/60 border border-white/20 text-[#f4f1ec] hover:bg-white hover:text-black transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>LEAVE</span>
          </button>

          <span
            className={`text-[11px] tracking-[0.04em] text-white/60 transition-opacity duration-700 ${
              hintVisible && !noteOpen && !blackout ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}
          >
            {controlHint}
          </span>
        </div>
      </header>

      {/* Eerie floating story words drifting in upper-mid darkness */}
      <div
        className={`pointer-events-none absolute top-[18%] left-0 right-0 z-10 flex justify-center px-6 transition-opacity duration-1000 ${
          storyVisible && !noteOpen && !blackout ? 'opacity-90' : 'opacity-0'
        }`}
        aria-hidden={!storyVisible}
      >
        <p
          className="text-base sm:text-lg tracking-[0.08em] text-[#e8e4dc] text-center max-w-md"
          style={{
            fontFamily: '"Courier New", Courier, monospace',
            textShadow: '0 0 18px rgba(255, 240, 215, 0.25), 0 2px 10px rgba(0,0,0,0.95)',
          }}
        >
          {storyWord}
        </p>
      </div>

      {/* Contextual interaction prompt: TAP TO OPEN DOOR / TAP TO OPEN LETTER / READING... */}
      {actionPrompt && !noteOpen && !blackout && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pt-28">
          {promptInteractive ? (
            <button
              type="button"
              onClick={() => controllerRef.current?.triggerAction()}
              className="pointer-events-auto min-h-[44px] px-5 text-xs tracking-[0.2em] uppercase border border-white/45 bg-black/75 text-[#f4eee2] hover:bg-white hover:text-black transition-colors cursor-pointer"
              style={{ fontFamily: '"Courier New", Courier, monospace' }}
            >
              {actionPrompt}
            </button>
          ) : (
            <span
              className="text-xs tracking-[0.24em] uppercase text-[#f4eee2]/85"
              style={{
                fontFamily: '"Courier New", Courier, monospace',
                textShadow: '0 2px 12px rgba(0,0,0,0.95)',
              }}
            >
              {actionPrompt}
            </span>
          )}
        </div>
      )}

      {/* Mobile touch joystick (bottom-left) */}
      {isTouchDevice && !noteOpen && !blackout && (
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
          className="absolute bottom-6 left-6 z-20 w-24 h-24 rounded-full border border-white/20 bg-black/45 flex items-center justify-center touch-none select-none"
        >
          <div
            className="w-10 h-10 rounded-full border border-white/40 bg-white/15 pointer-events-none"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>
      )}

      {/* Artist's Enhanced Reactive Poetry full-screen experience with 3-try exit refusal */}
      {noteOpen && <ReactivePoetryOverlay onComplete={handlePoetryComplete} />}

      {/* Final pure-black screen after reaching hand grab before kicking player back to hallway */}
      {blackout && <div className="fixed inset-0 z-[60] bg-black" />}
    </div>
  );
};
