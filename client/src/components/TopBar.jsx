import {
  FiMaximize,
  FiMinimize,
  FiSettings,
  FiVolume2,
  FiVolumeX,
} from "react-icons/fi";
import "./TopBar.css";

export default function TopBar({ muted, onToggleMute, fullscreen, onOpenSettings }) {
  return (
    <header className="topbar">
      <div className="brand">
        <img src="/avatars/KukuysLogo.png" alt="" className="brand-logo" />
        <h1 className="brand-title">
          Kukuys <span>Race</span>
        </h1>
      </div>
      <nav className="topbar-actions" aria-label="App controls">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleMute}
          aria-pressed={muted}
          aria-label={muted ? "Unmute sound" : "Mute sound"}
          title={muted ? "Unmute" : "Mute"}
        >
          {muted ? <FiVolumeX /> : <FiVolume2 />}
        </button>
        {fullscreen.supported && (
          <button
            type="button"
            className="icon-btn"
            onClick={fullscreen.toggle}
            aria-label={fullscreen.isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen.isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          >
            {fullscreen.isFullscreen ? <FiMinimize /> : <FiMaximize />}
          </button>
        )}
        <button
          type="button"
          className="icon-btn icon-btn--accent"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <FiSettings />
        </button>
      </nav>
    </header>
  );
}
