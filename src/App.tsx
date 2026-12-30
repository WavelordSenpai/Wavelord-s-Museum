import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_ARTWORKS,
  getArtworksForWing,
  type ArtworkEntry,
} from './data/exhibition';
import type { WingId } from './data/wingsCatalog';
import { Museum3DView } from './components/Museum3DView';
import { ConceptWorldView } from './components/ConceptWorldView';
import { PendingWorldModal } from './components/PendingWorldModal';
import type { CameraPose } from './worlds/museumScene';

const VISITED_STORAGE_KEY = 'wave-museum-wing1-visited';

export default function App() {
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(VISITED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {
      // Ignore storage errors inside restricted iframes
    }
    return new Set();
  });

  const [hasEnteredMuseum, setHasEnteredMuseum] = useState(false);
  const [activeWing, setActiveWing] = useState<WingId>(1);
  const [savedPose, setSavedPose] = useState<CameraPose | null>(null);
  const [activeArtwork, setActiveArtwork] = useState<ArtworkEntry | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify([...visitedIds]));
    } catch {
      // Ignore storage write errors
    }
  }, [visitedIds]);

  const wingArtworks = useMemo(
    () => getArtworksForWing(activeWing),
    [activeWing]
  );

  const handleSelectWing = useCallback(
    (wing: WingId, spawnAtEnd = false) => {
      const targetItems = getArtworksForWing(wing);
      const perSide = Math.ceil(targetItems.length / 2);
      const farZ = -10.0 - Math.max(1, perSide) * 4.6 + 1.5;

      setActiveWing(wing);
      setSavedPose(
        spawnAtEnd
          ? { x: 0, y: 1.72, z: farZ, yaw: Math.PI, pitch: 0.02 }
          : { x: 0, y: 1.72, z: 4.5, yaw: 0, pitch: 0.02 }
      );
    },
    []
  );

  const handleEnterArtwork = useCallback(
    (artwork: ArtworkEntry, returnPose: CameraPose) => {
      setActiveWing(artwork.wing);
      setSavedPose(returnPose);
      setVisitedIds((prev) => {
        if (prev.has(artwork.id)) return prev;
        const next = new Set(prev);
        next.add(artwork.id);
        return next;
      });
      setActiveArtwork(artwork);
    },
    []
  );

  const handleLeaveWorld = useCallback(() => {
    setActiveArtwork(null);
  }, []);

  if (activeArtwork) {
    if (activeArtwork.worldStatus === 'COMING SOON') {
      return (
        <PendingWorldModal artwork={activeArtwork} onClose={handleLeaveWorld} />
      );
    }
    return (
      <ConceptWorldView artwork={activeArtwork} onLeave={handleLeaveWorld} />
    );
  }

  return (
    <Museum3DView
      activeWing={activeWing}
      wingArtworks={wingArtworks}
      allArtworks={ALL_ARTWORKS}
      visitedIds={visitedIds}
      hasEntered={hasEnteredMuseum}
      savedPose={savedPose}
      onMuseumEntered={() => setHasEnteredMuseum(true)}
      onSelectWing={handleSelectWing}
      onEnterArtwork={handleEnterArtwork}
    />
  );
}
