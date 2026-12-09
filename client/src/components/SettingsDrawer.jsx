import { useEffect, useId, useRef, useState } from "react";
import { FiClock, FiCoffee, FiShuffle, FiUsers, FiX } from "react-icons/fi";
import { MAX_RECOMMENDED_PLAYERS, parseNames, toPlayers } from "../lib/players";
import { shuffle } from "../lib/raceEngine";
import { MAX_DURATION, MIN_DURATION } from "../lib/storage";
import Avatar from "./Avatar";
import "./SettingsDrawer.css";

const TABS = [
  { id: "players", label: "Players", icon: <FiUsers /> },
  { id: "timer", label: "Timer", icon: <FiClock /> },
  { id: "support", label: "Support", icon: <FiCoffee /> },
];
const PRESETS = [10, 30, 60];

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Rendered only while open; the parent mounts/unmounts it. */
export default function SettingsDrawer({ names, duration, onSave, onClose }) {
  const [tab, setTab] = useState("players");
  const [text, setText] = useState(names.join("\n"));
  const [timer, setTimer] = useState(String(duration));
  const panelRef = useRef(null);
  const ids = useId();

  const draftNames = parseNames(text);
  const draftPlayers = toPlayers(draftNames);
  const timerNum = Number(timer);
  const timerValid =
    timer.trim() !== "" &&
    Number.isInteger(timerNum) &&
    timerNum >= MIN_DURATION &&
    timerNum <= MAX_DURATION;

  // Focus management: focus inside on open, restore on close, trap Tab, Esc closes.
  useEffect(() => {
    const previous = document.activeElement;
    panelRef.current?.querySelector(FOCUSABLE)?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const removeAt = (index) =>
    setText(draftNames.filter((_, i) => i !== index).join("\n"));

  const save = () => {
    if (!timerValid) {
      setTab("timer");
      return;
    }
    onSave({ names: draftNames, duration: timerNum });
  };

  const onTabKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = null;
    if (e.key === "ArrowRight") next = TABS[(i + 1) % TABS.length];
    if (e.key === "ArrowLeft") next = TABS[(i - 1 + TABS.length) % TABS.length];
    if (next) {
      e.preventDefault();
      setTab(next.id);
      document.getElementById(`${ids}-tab-${next.id}`)?.focus();
    }
  };

  return (
    <div className="drawer-root" onKeyDown={onKeyDown}>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <section
        ref={panelRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
      >
        <header className="drawer-head">
          <h2 id={`${ids}-title`}>Settings</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <FiX />
          </button>
        </header>

        <div className="drawer-tabs" role="tablist" aria-label="Settings sections">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              id={`${ids}-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls={`${ids}-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              className="drawer-tab"
              onClick={() => setTab(id)}
              onKeyDown={onTabKey}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        <div
          className="drawer-body"
          role="tabpanel"
          id={`${ids}-panel-${tab}`}
          aria-labelledby={`${ids}-tab-${tab}`}
        >
          {tab === "players" && (
            <>
              <label className="field-label" htmlFor={`${ids}-names`}>
                Racers <span className="muted">(one name per line)</span>
              </label>
              <textarea
                id={`${ids}-names`}
                className="field-textarea"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={"Abat\nArmel\nBossku"}
                spellCheck="false"
              />
              <div className="players-toolbar">
                <span className="muted">
                  {draftPlayers.length} racer{draftPlayers.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setText(shuffle(draftNames).join("\n"))}
                  disabled={draftNames.length < 2}
                >
                  <FiShuffle /> Shuffle
                </button>
              </div>
              {draftPlayers.length > MAX_RECOMMENDED_PLAYERS && (
                <p className="warn">
                  More than {MAX_RECOMMENDED_PLAYERS} racers will get crowded; lanes
                  will scroll.
                </p>
              )}
              <ul className="chips" aria-label="Racer preview">
                {draftPlayers.map((p, i) => (
                  <li key={`${p.name}-${i}`} className="chip">
                    <Avatar player={p} className="chip-avatar" />
                    <span className="chip-name">{p.name}</span>
                    <button
                      type="button"
                      className="chip-remove"
                      onClick={() => removeAt(i)}
                      aria-label={`Remove ${p.name}`}
                    >
                      <FiX />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {tab === "timer" && (
            <>
              <label className="field-label" htmlFor={`${ids}-timer`}>
                Race length <span className="muted">(seconds)</span>
              </label>
              <div className="timer-row">
                <input
                  id={`${ids}-timer`}
                  className="field-input"
                  type="number"
                  inputMode="numeric"
                  min={MIN_DURATION}
                  max={MAX_DURATION}
                  value={timer}
                  onChange={(e) => setTimer(e.target.value)}
                  aria-invalid={!timerValid}
                  aria-describedby={`${ids}-timer-help`}
                />
                <input
                  className="field-range"
                  type="range"
                  min={MIN_DURATION}
                  max={MAX_DURATION}
                  value={timerValid ? timerNum : MIN_DURATION}
                  onChange={(e) => setTimer(e.target.value)}
                  aria-label="Race length slider"
                />
              </div>
              <p
                id={`${ids}-timer-help`}
                className={timerValid ? "muted" : "warn"}
              >
                Whole seconds from {MIN_DURATION} to {MAX_DURATION}.
              </p>
              <div className="presets" role="group" aria-label="Presets">
                {PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`btn btn--sm ${timerNum === s ? "btn--yellow" : "btn--ghost"}`}
                    aria-pressed={timerNum === s}
                    onClick={() => setTimer(String(s))}
                  >
                    {s}s
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === "support" && (
            <div className="support">
              <p className="support-title">Baka naman! 😊</p>
              <p className="muted">Enjoying Kukuys Race? Buy the dev a coffee.</p>
              <img
                src="/images/qrcode.jpg"
                alt="QR code for a coffee donation"
                className="support-qr"
              />
            </div>
          )}
        </div>

        <footer className="drawer-foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--green"
            onClick={save}
            disabled={!timerValid}
          >
            Save
          </button>
        </footer>
      </section>
    </div>
  );
}
