import Avatar from "./Avatar";
import "./Runner.css";

// Face per pose; no pose means a finished non-winner.
const EXPRESSION = { ready: "ready", run: "run", cheer: "joy" };

/**
 * A stickman with a side-profile smiley as its head. Limb angles come from CSS
 * custom properties (see Runner.css), so poses are set by classes and the run
 * cycle by a `--ph` (stride phase, radians) value written by the race loop.
 *
 * SVG units: 40 × 60. Joints: shoulder (20,9), elbow (20,19),
 * hip (20,28), knee (20,43).
 */
export default function Runner({ player, pose, className = "" }) {
  return (
    <span
      className={`runner ${pose ? `runner--${pose}` : ""} ${className}`}
      style={{ "--jersey": player.color }}
    >
      <span className="runner-figure">
        <svg
          className="runner-body"
          viewBox="0 0 40 60"
          preserveAspectRatio="xMidYMax meet"
          aria-hidden="true"
          focusable="false"
        >
          <ellipse className="runner-shadow" cx="20" cy="58.5" rx="13" ry="2.2" />

          {/* Far-side limbs, drawn behind the torso. */}
          <g className="limb limb--thigh-b">
            <line x1="20" y1="28" x2="20" y2="43" />
            <g className="limb limb--shin-b">
              <line x1="20" y1="43" x2="20" y2="56" />
            </g>
          </g>
          <g className="limb limb--uarm-b">
            <line x1="20" y1="9" x2="20" y2="19" />
            <g className="limb limb--farm-b">
              <line x1="20" y1="19" x2="20" y2="28" />
            </g>
          </g>

          <line x1="20" y1="5" x2="20" y2="28" />
          <rect className="runner-jersey" x="13.5" y="6.5" width="13" height="18" rx="5" />

          {/* Near-side limbs, in front of the torso. */}
          <g className="limb limb--thigh-f">
            <line x1="20" y1="28" x2="20" y2="43" />
            <g className="limb limb--shin-f">
              <line x1="20" y1="43" x2="20" y2="56" />
            </g>
          </g>
          <g className="limb limb--uarm-f">
            <line x1="20" y1="9" x2="20" y2="19" />
            <g className="limb limb--farm-f">
              <line x1="20" y1="19" x2="20" y2="28" />
            </g>
          </g>
        </svg>
        <Avatar
          player={player}
          className="runner-head"
          expression={EXPRESSION[pose] ?? "tired"}
        />
      </span>
    </span>
  );
}
