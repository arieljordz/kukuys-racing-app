import { useCallback, useEffect, useMemo, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import TopBar from "./components/TopBar";
import Hud from "./components/Hud";
import RaceTrack from "./components/RaceTrack";
import Leaderboard from "./components/Leaderboard";
import Countdown from "./components/Countdown";
import SettingsDrawer from "./components/SettingsDrawer";
import WinnerOverlay from "./components/WinnerOverlay";
import { useRace } from "./hooks/useRace";
import { useFullscreen } from "./hooks/useFullscreen";
import { useReducedMotion } from "./hooks/useMediaQuery";
import { toPlayers } from "./lib/players";
import { sound } from "./lib/sound";
import {
  loadDuration,
  loadMuted,
  loadNames,
  saveDuration,
  saveMuted,
  saveNames,
} from "./lib/storage";
import "./App.css";

// After the run-out ends (about 1.3s after the winner crosses).
const OVERLAY_DELAY_MS = 400;

export default function App() {
  const [names, setNames] = useState(loadNames);
  const [duration, setDuration] = useState(loadDuration);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(loadMuted);
  const [removed, setRemoved] = useState(() => new Set());
  const [showWinner, setShowWinner] = useState(false);
  const [startRequest, setStartRequest] = useState(0);
  const fullscreen = useFullscreen();
  const reducedMotion = useReducedMotion();

  const allPlayers = useMemo(() => toPlayers(names), [names]);
  const playersById = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p])),
    [allPlayers]
  );
  const players = useMemo(
    () => allPlayers.filter((p) => !removed.has(p.id)),
    [allPlayers, removed]
  );

  const race = useRace({
    players,
    durationSec: duration,
    onCount: sound.countdown,
    onOvertake: sound.whoosh,
    onStep: sound.footstep,
    onFinalStretch: sound.speedUpMusic,
    onCross: sound.finish,
  });
  const { phase, start: startRace } = race;

  // Let the field come to rest and the winner cheer before the overlay.
  useEffect(() => {
    if (phase !== "finished") return;
    const id = setTimeout(() => setShowWinner(true), OVERLAY_DELAY_MS);
    return () => clearTimeout(id);
  }, [phase]);

  // Music follows the race phase.
  useEffect(() => {
    if (phase === "running") sound.playMusic();
    else if (phase === "paused") sound.pauseMusic();
    else sound.stopMusic();
  }, [phase]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  const beginRace = useCallback(() => {
    sound.unlock();
    sound.stopApplause();
    setShowWinner(false);
    startRace();
  }, [startRace]);

  const handleStart = () => {
    if (!players.length) {
      toast.warning("Add players in Settings to start the race.");
      return;
    }
    beginRace();
  };

  // "Remove winner & race again": wait for the new player list to reach the
  // race hook before starting.
  useEffect(() => {
    if (startRequest > 0) beginRace();
  }, [startRequest, beginRace]);

  const removeWinnerAndRace = () => {
    const winnerId = race.result?.winnerId;
    if (!winnerId) return;
    setRemoved((prev) => new Set(prev).add(winnerId));
    setShowWinner(false);
    setStartRequest((n) => n + 1);
  };

  const handleReset = () => {
    sound.stopApplause();
    race.reset();
  };

  const saveSettings = ({ names: nextNames, duration: nextDuration }) => {
    saveNames(nextNames);
    saveDuration(nextDuration);
    setNames(nextNames);
    setDuration(nextDuration);
    setRemoved(new Set());
    setSettingsOpen(false);
    toast.success("Settings saved.");
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    saveMuted(next);
  };

  const leaderId = race.result?.winnerId ?? race.standings[0];

  return (
    <div className="app">
      <TopBar
        muted={muted}
        onToggleMute={toggleMute}
        fullscreen={fullscreen}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="stage">
        <Hud
          phase={race.phase}
          timeLeft={race.timeLeft}
          progressRef={race.progressRef}
          leaderName={playersById.get(leaderId)?.name}
          removedCount={removed.size}
          onStart={handleStart}
          onPause={race.pause}
          onResume={race.resume}
          onReset={handleReset}
          onRestoreAll={() => setRemoved(new Set())}
        />
        <div className="stage-track">
          <RaceTrack
            players={players}
            phase={race.phase}
            winnerId={race.result?.winnerId ?? null}
            registerRacer={race.registerRacer}
            registerRun={race.registerRun}
            onAddPlayers={() => setSettingsOpen(true)}
          />
          <Countdown count={race.count} />
        </div>
        <Leaderboard
          standings={race.standings}
          playersById={playersById}
          phase={race.phase}
        />
      </main>

      {showWinner && race.result && (
        <WinnerOverlay
          result={race.result}
          playersById={playersById}
          reducedMotion={reducedMotion}
          canRemove={players.length > 1}
          onRaceAgain={beginRace}
          onRemoveAndRace={removeWinnerAndRace}
          onClose={() => setShowWinner(false)}
        />
      )}

      {settingsOpen && (
        <SettingsDrawer
          names={names}
          duration={duration}
          onSave={saveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <ToastContainer position="top-center" autoClose={2000} theme="colored" />
    </div>
  );
}
