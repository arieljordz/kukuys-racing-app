import { useEffect, useId, useRef } from "react";
import { FiRefreshCw, FiUserMinus, FiX } from "react-icons/fi";
import Avatar from "./Avatar";
import Confetti from "./Confetti";
import Runner from "./Runner";
import "./WinnerOverlay.css";

export default function WinnerOverlay({
  result,
  playersById,
  reducedMotion,
  canRemove,
  onRaceAgain,
  onRemoveAndRace,
  onClose,
}) {
  const titleId = useId();
  const primaryRef = useRef(null);
  const winner = playersById.get(result.winnerId);
  const [first, second, third] = result.finishOrder.map((id) => playersById.get(id));

  useEffect(() => {
    const previous = document.activeElement;
    primaryRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") onClose();
    if (e.key === "Tab") {
      const items = [...e.currentTarget.querySelectorAll("button:not([disabled])")];
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }
  };

  if (!winner) return null;

  return (
    <div
      className="winner"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
    >
      {!reducedMotion && <Confetti />}
      <div className="winner-card card">
        <button
          type="button"
          className="icon-btn winner-close"
          onClick={onClose}
          aria-label="Close"
        >
          <FiX />
        </button>

        <p className="winner-kicker">🏁 Winner!</p>
        <Runner player={winner} pose="cheer" className="winner-runner" />
        <h2 id={titleId} className="winner-name">
          {winner.name}
        </h2>

        {second && (
          <ol className="podium" aria-label="Top 3">
            {[second, first, third].map((p, i) =>
              p ? (
                <li key={p.id} className={`podium-step podium-step--${[2, 1, 3][i]}`}>
                  <Avatar player={p} className="podium-avatar" />
                  <span className="podium-name">{p.name}</span>
                  <span className="podium-block">{[2, 1, 3][i]}</span>
                </li>
              ) : (
                <li key="empty" className="podium-step podium-step--empty" aria-hidden="true" />
              )
            )}
          </ol>
        )}

        <div className="winner-actions">
          <button
            ref={primaryRef}
            type="button"
            className="btn btn--green"
            onClick={onRaceAgain}
          >
            <FiRefreshCw /> Race again
          </button>
          {canRemove && (
            <button type="button" className="btn btn--yellow" onClick={onRemoveAndRace}>
              <FiUserMinus /> Remove winner & race again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
