import { FiFlag, FiPause, FiPlay, FiRotateCcw, FiRefreshCw } from "react-icons/fi";
import "./Hud.css";

export default function Hud({
  phase,
  timeLeft,
  progressRef,
  leaderName,
  removedCount,
  onStart,
  onPause,
  onResume,
  onReset,
  onRestoreAll,
}) {
  const busy = phase === "countdown" || phase === "running" || phase === "finishing";
  const over = phase === "finishing" || phase === "finished";

  return (
    <section className="hud card" aria-label="Race controls">
      <div className="hud-timer">
        <div className="hud-time" role="timer" aria-label={`${timeLeft} seconds left`}>
          {timeLeft}
          <small>s</small>
        </div>
        <div className="hud-bar" aria-hidden="true">
          <div ref={progressRef} className="hud-bar-fill" />
        </div>
      </div>

      <div className="hud-controls">
        {phase === "running" && (
          <button type="button" className="btn btn--yellow" onClick={onPause}>
            <FiPause /> Pause
          </button>
        )}
        {phase === "paused" && (
          <button type="button" className="btn btn--green" onClick={onResume}>
            <FiPlay /> Resume
          </button>
        )}
        {(phase === "idle" || phase === "finished" || phase === "countdown") && (
          <button
            type="button"
            className="btn btn--green"
            onClick={onStart}
            disabled={phase === "countdown"}
          >
            {phase === "finished" ? <FiRefreshCw /> : <FiFlag />}
            {phase === "finished" ? "Race again" : "Start"}
          </button>
        )}
        <button
          type="button"
          className="btn btn--pink"
          onClick={onReset}
          disabled={phase === "idle"}
        >
          <FiRotateCcw /> Reset
        </button>
      </div>

      <div className="hud-meta">
        {leaderName && (
          <p className="hud-leader" aria-live="polite">
            {over ? "Winner" : "Leader"}: <strong>{leaderName}</strong>
          </p>
        )}
        {removedCount > 0 && (
          <button
            type="button"
            className="chip-btn"
            onClick={onRestoreAll}
            disabled={busy}
          >
            <FiRotateCcw /> Restore all ({removedCount} out)
          </button>
        )}
      </div>
    </section>
  );
}
