import { useCallback, useMemo, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import TopBar from "./components/TopBar";
import Hud from "./components/Hud";
import RaceTrack from "./components/RaceTrack";
import Leaderboard from "./components/Leaderboard";
import Countdown from "./components/Countdown";
import SettingsDrawer from "./components/SettingsDrawer";
import { useRace } from "./hooks/useRace";
import { useFullscreen } from "./hooks/useFullscreen";
import { toPlayers } from "./lib/players";
import {
  loadDuration,
  loadMuted,
  loadNames,
  saveDuration,
  saveMuted,
  saveNames,
} from "./lib/storage";
import "./App.css";

export default function App() {
  const [names, setNames] = useState(loadNames);
  const [duration, setDuration] = useState(loadDuration);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(loadMuted);
  const [removed, setRemoved] = useState(() => new Set());
  const fullscreen = useFullscreen();

  const allPlayers = useMemo(() => toPlayers(names), [names]);
  const playersById = useMemo(
    () => new Map(allPlayers.map((p) => [p.id, p])),
    [allPlayers]
  );
  const players = useMemo(
    () => allPlayers.filter((p) => !removed.has(p.id)),
    [allPlayers, removed]
  );

  const race = useRace({ players, durationSec: duration });

  const handleStart = useCallback(() => {
    if (!players.length) {
      toast.warning("Add players in Settings to start the race.");
      return;
    }
    race.start();
  }, [players.length, race]);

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
    setMuted((m) => {
      saveMuted(!m);
      return !m;
    });
  };

  const leaderId =
    race.phase === "finished" ? race.result?.winnerId : race.standings[0];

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
          onReset={race.reset}
          onRestoreAll={() => setRemoved(new Set())}
        />
        <div className="stage-track">
          <RaceTrack
            players={players}
            phase={race.phase}
            winnerId={race.phase === "finished" ? race.result?.winnerId : null}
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
