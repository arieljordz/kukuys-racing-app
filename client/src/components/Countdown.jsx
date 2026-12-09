import "./Countdown.css";

export default function Countdown({ count }) {
  if (count === null) return null;
  return (
    <div className="countdown" aria-live="assertive">
      <span key={count} className={`countdown-num ${count === "GO" ? "is-go" : ""}`}>
        {count === "GO" ? "GO!" : count}
      </span>
    </div>
  );
}
