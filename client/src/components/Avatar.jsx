import "./Avatar.css";

/*
 * Side-profile smiley facing right. SVG units 40 × 40:
 * head circle centred (19, 21) r 14, eye (27, 17.5), mouth around (28, 27),
 * nose bump on the right edge, hair and headwear over the top-back.
 *
 * expression: neutral | ready | run | joy | tired
 */

const INK = "#1d1b3a";
const SKIN = "#ffd23f";

const line = { stroke: INK, strokeWidth: 2, strokeLinecap: "round", fill: "none" };

function Hair({ style, color }) {
  const common = { fill: color, stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round" };
  switch (style) {
    case "buzz":
      return <path {...common} d="M6.2 19.5 Q5.5 7.5 19 7 Q28 7 30.6 12.5 Q21 10.2 14 13 Q9 15.2 6.2 19.5z" />;
    case "spiky":
      return (
        <path
          {...common}
          d="M6.4 18 L4 10 L9.8 12 L10.5 4 L15.2 9.6 L18.5 2.5 L20.8 8.8 L26 5 L25.6 10.6 L30.5 9.8 Q20 9.2 13 13 Q8.6 15 6.4 18z"
        />
      );
    case "curly":
      return (
        <g {...common}>
          <circle cx="7.4" cy="18" r="3.4" />
          <circle cx="8.6" cy="12.6" r="4" />
          <circle cx="13" cy="8.6" r="4.2" />
          <circle cx="18.6" cy="7.2" r="4" />
          <circle cx="24" cy="8.2" r="3.5" />
        </g>
      );
    case "swoop":
      return <path {...common} d="M5.8 20 Q3.6 6 20 5.4 Q29.6 5.6 32 12.4 Q22.5 8.6 16 12 Q10 14.4 5.8 20z" />;
    case "ponytail":
      return (
        <g {...common}>
          <path d="M7 13 Q-1.5 13.5 0.8 25 Q4 19.5 7.6 17.5z" />
          <path d="M6 19.5 Q5 7 19 6.4 Q27.5 6.4 30 11.4 Q20.4 9.6 13.2 13 Q8.2 15.6 6 19.5z" />
        </g>
      );
    default:
      return null; // bald
  }
}

function Headwear({ type, color }) {
  const common = { fill: color, stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" };
  if (type === "cap") {
    return (
      <g {...common}>
        <path d="M5.4 16.4 Q5.6 5.2 19 5.2 Q30.4 5.2 31.6 14.2z" />
        <path d="M28.6 13.6 H38.4 Q39 16 36.4 16.1 H29.4z" />
      </g>
    );
  }
  if (type === "headband") {
    return (
      <g {...common} strokeWidth="1.5">
        <path d="M5.6 15.4 Q18 8.8 31.6 12.8 L32.4 16.4 Q18 12.6 5.4 19.2z" />
        <path d="M6.6 15.8 L1.4 13.2 L2.2 18.6z" />
      </g>
    );
  }
  return null;
}

function Eye({ expression, extra }) {
  if (extra === "sunglasses") {
    return (
      <g>
        <path d="M16 16 H23" {...line} strokeWidth="1.6" />
        <path d="M22.4 14.6 H31.4 Q31.8 20.2 27 20.2 Q22.2 20.2 22.4 14.6z" fill={INK} />
        <path d="M24.2 15.8 h2.4" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      </g>
    );
  }
  let eye;
  if (expression === "joy") eye = <path d="M24.8 18.4 Q27 15 29.2 18.4" {...line} />;
  else if (expression === "tired")
    eye = (
      <g>
        <ellipse cx="27" cy="18.4" rx="1.6" ry="1.3" fill={INK} />
        <path d="M24.6 17 H29.4" {...line} strokeWidth="1.8" />
      </g>
    );
  else eye = <ellipse cx="27" cy="17.6" rx="1.7" ry="2.2" fill={INK} />;

  return (
    <g>
      {eye}
      {expression === "ready" && <path d="M23.8 13.4 L30.4 15.2" {...line} strokeWidth="2.2" />}
      {extra === "glasses" && (
        <g>
          <circle cx="27" cy="17.6" r="3.6" fill="rgba(255,255,255,0.25)" stroke={INK} strokeWidth="1.5" />
          <path d="M23.4 17.4 H16" {...line} strokeWidth="1.4" />
        </g>
      )}
    </g>
  );
}

function Mouth({ expression }) {
  switch (expression) {
    case "ready":
      return <path d="M25.6 27.4 H31.4" {...line} />;
    case "run":
      return <path d="M25 25.4 Q28.6 25.8 32.2 24.8 Q31.6 30.4 28.2 30 Q25.2 29.6 25 25.4z" fill={INK} />;
    case "joy":
      return (
        <g>
          <path d="M23.8 24.8 Q28.4 25.4 32.8 23.6 Q32.4 31.4 27.8 31 Q23.8 30.6 23.8 24.8z" fill={INK} />
          <path d="M25.6 29.2 Q27.8 27.4 30 29.2 Q27.8 31 25.6 29.2z" fill="#ff6b81" />
        </g>
      );
    case "tired":
      return <path d="M25 27.6 q1.6 -1.6 3.2 0 t3.2 0" {...line} />;
    default:
      return <path d="M25 26.2 Q28.6 29.4 32 25.8" {...line} />;
  }
}

export default function Avatar({ player, className = "", expression = "neutral" }) {
  const face = player.face;
  return (
    <span className={`avatar ${className}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        {face.hair === "ponytail" || face.hair === "curly" ? (
          <Hair style={face.hair} color={face.hairColor} />
        ) : null}
        {/* Head */}
        <circle cx="19" cy="21" r="14" fill={SKIN} stroke={INK} strokeWidth="2.2" />
        {/* Nose: a clear bump on the front so the head reads as a profile */}
        <path
          d="M32 15.8 Q35.2 17.4 37.6 20.6 Q38 22.6 35.6 22.9 L32.4 23.2"
          fill={SKIN}
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Blush */}
        <ellipse cx="23.2" cy="24.2" rx="2.2" ry="1.3" fill="#ff8a5c" opacity="0.45" />

        {face.hair !== "ponytail" && face.hair !== "curly" && (
          <Hair style={face.hair} color={face.hairColor} />
        )}
        <Headwear type={face.headwear} color={player.color} />

        {face.extra === "freckles" && (
          <g fill="#c8641c">
            <circle cx="28.6" cy="21.6" r="0.7" />
            <circle cx="30.6" cy="21" r="0.7" />
            <circle cx="29.8" cy="22.9" r="0.7" />
          </g>
        )}
        <Eye expression={expression} extra={face.extra} />
        <Mouth expression={expression} />

        {expression === "tired" && (
          <path d="M8.4 7.4 Q5.6 11.2 8.4 12.8 Q11.2 11.2 8.4 7.4z" fill="#6fd3ff" stroke={INK} strokeWidth="1" />
        )}
      </svg>
    </span>
  );
}
