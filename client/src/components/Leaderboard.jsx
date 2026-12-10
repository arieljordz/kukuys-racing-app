import Avatar from "./Avatar";
import "./Leaderboard.css";

export default function Leaderboard({ standings, playersById, phase }) {
  const rows = standings.map((id) => playersById.get(id)).filter(Boolean);

  return (
    <aside className="board card" aria-label="Live ranking">
      <h2 className="board-title">
        {phase === "finished" || phase === "finishing" ? "Final top 5" : "Live top 5"}
      </h2>
      {rows.length === 0 ? (
        <p className="board-empty">Positions appear when the race starts.</p>
      ) : (
        <ol className="board-list">
          {rows.map((p, i) => (
            <li key={p.id} className="board-row">
              <span className="board-rank">{i + 1}</span>
              <Avatar player={p} className="board-avatar" />
              <span className="board-name">{p.name}</span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
