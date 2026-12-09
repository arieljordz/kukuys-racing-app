import { FiUserPlus } from "react-icons/fi";
import Runner from "./Runner";
import "./RaceTrack.css";

const POSE = {
  idle: "ready",
  countdown: "ready",
  running: "run",
  paused: "run",
  finished: null,
};

export default function RaceTrack({
  players,
  phase,
  winnerId,
  registerRacer,
  registerRun,
  onAddPlayers,
}) {
  if (!players.length) {
    return (
      <div className="track track--empty card">
        <p className="track-empty-title">No racers yet</p>
        <p className="track-empty-text">Add names in Settings to fill the starting grid.</p>
        <button type="button" className="btn btn--green" onClick={onAddPlayers}>
          <FiUserPlus /> Add players
        </button>
      </div>
    );
  }

  return (
    <div
      className={`track card is-${phase}`}
      style={{ "--lanes": players.length }}
      role="group"
      aria-label={`Race track with ${players.length} racers`}
    >
      <div className="track-lanes">
        {players.map((p, i) => (
          <div
            key={p.id}
            className={`lane ${winnerId === p.id ? "lane--winner" : ""}`}
          >
            <div className="lane-gate" style={{ "--ring": p.color }}>
              <span className="lane-num">{i + 1}</span>
              <span className="lane-name" title={p.name}>
                {p.name}
              </span>
            </div>
            <div className="lane-run" ref={i === 0 ? registerRun : undefined}>
              <div
                className="racer"
                ref={registerRacer(p.id)}
                style={{ "--i": i }}
              >
                <Runner
                  player={p}
                  pose={winnerId === p.id ? "cheer" : POSE[phase]}
                  className="racer-runner"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
