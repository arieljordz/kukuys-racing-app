import "./Avatar.css";

/*
 * Side-profile smiley facing right. SVG units 40 × 40:
 * Profile: head circle centred (19, 21) r 14, eye (27, 17.5), mouth around (28, 27),
 * hair and headwear over the top-back. Front view (winner): centred head.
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

/* ---- Front view (the winner faces the crowd) ---------------------------- */

function FrontHair({ style, color }) {
  const common = { fill: color, stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round" };
  switch (style) {
    case "buzz":
      return <path {...common} d="M6.6 18 Q6 7 20 6.6 Q34 7 33.4 18 Q28 12.2 20 12.2 Q12 12.2 6.6 18z" />;
    case "spiky":
      return (
        <path
          {...common}
          d="M6.6 17 L4.6 9.4 L10 11.4 L10.8 4 L15.6 9 L20 2.4 L24.4 9 L29.2 4 L30 11.4 L35.4 9.4 L33.4 17 Q27.4 11.6 20 11.6 Q12.6 11.6 6.6 17z"
        />
      );
    case "swoop":
      return <path {...common} d="M6.6 19 Q5 6 20 6 Q33.4 6 33.6 16 Q26 10 18 12.6 Q11 14.6 6.6 19z" />;
    default:
      return null; // bald; curly and ponytail are drawn behind the head
  }
}

function FrontHairBack({ style, color }) {
  const common = { fill: color, stroke: INK, strokeWidth: 1.5 };
  if (style === "curly") {
    return (
      <g {...common}>
        {[
          [7.2, 16.4],
          [10.4, 10.6],
          [15.6, 7.2],
          [24.4, 7.2],
          [29.6, 10.6],
          [32.8, 16.4],
          [20, 6.2],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
        ))}
      </g>
    );
  }
  if (style === "ponytail") {
    return (
      <g {...common}>
        <circle cx="20" cy="4.6" r="4" />
        <path d="M6.6 18 Q6 7 20 6.6 Q34 7 33.4 18z" />
      </g>
    );
  }
  return null;
}

function FrontHeadwear({ type, color }) {
  const common = { fill: color, stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" };
  if (type === "cap") {
    return (
      <g {...common}>
        <path d="M5.6 17 Q5.6 5 20 5 Q34.4 5 34.4 17z" />
        <path d="M7.6 16.6 Q20 12.8 32.4 16.6 Q32.6 19.8 20 18.8 Q7.4 19.8 7.6 16.6z" />
      </g>
    );
  }
  if (type === "headband") {
    return (
      <path
        {...common}
        strokeWidth="1.5"
        d="M6 14.4 Q20 9.8 34 14.4 L34.2 18 Q20 13.6 5.8 18z"
      />
    );
  }
  return null;
}

function FrontFace({ player }) {
  const face = player.face;
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <FrontHairBack style={face.hair} color={face.hairColor} />
      <circle cx="20" cy="21" r="14" fill={SKIN} stroke={INK} strokeWidth="2.2" />
      <ellipse cx="11.4" cy="25" rx="2.4" ry="1.4" fill="#ff8a5c" opacity="0.45" />
      <ellipse cx="28.6" cy="25" rx="2.4" ry="1.4" fill="#ff8a5c" opacity="0.45" />
      <FrontHair style={face.hair} color={face.hairColor} />
      <FrontHeadwear type={face.headwear} color={player.color} />

      {face.extra === "freckles" && (
        <g fill="#c8641c">
          {[9.6, 11.8, 10.6, 28.2, 30.4, 29.4].map((cx, i) => (
            <circle key={i} cx={cx} cy={i % 3 === 2 ? 23.4 : 22.2} r="0.7" />
          ))}
        </g>
      )}

      {face.extra === "sunglasses" ? (
        <g fill={INK}>
          <path d="M9.6 16.4 H18.4 Q18.6 21.6 14 21.6 Q9.4 21.6 9.6 16.4z" />
          <path d="M21.6 16.4 H30.4 Q30.6 21.6 26 21.6 Q21.4 21.6 21.6 16.4z" />
          <path d="M18 17 H22" stroke={INK} strokeWidth="1.6" />
        </g>
      ) : (
        <g>
          {/* Happy closed eyes */}
          <path d="M11.6 19.6 Q14 16.2 16.4 19.6" {...line} />
          <path d="M23.6 19.6 Q26 16.2 28.4 19.6" {...line} />
          {face.extra === "glasses" && (
            <g fill="rgba(255,255,255,0.25)" stroke={INK} strokeWidth="1.5">
              <circle cx="14" cy="18.6" r="3.8" />
              <circle cx="26" cy="18.6" r="3.8" />
              <path d="M17.8 18.4 H22.2" fill="none" />
            </g>
          )}
        </g>
      )}

      {/* Big open smile with tongue */}
      <path d="M12.4 24.4 Q20 26.4 27.6 24.4 Q26.8 33.2 20 33.2 Q13.2 33.2 12.4 24.4z" fill={INK} />
      <path d="M16.4 30.6 Q20 27.8 23.6 30.6 Q20 33 16.4 30.6z" fill="#ff6b81" />
    </svg>
  );
}

/* ---- Side profile ---------------------------------------------------------- */

function ProfileFace({ player, expression }) {
  const face = player.face;
  return (
      <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        {face.hair === "ponytail" || face.hair === "curly" ? (
          <Hair style={face.hair} color={face.hairColor} />
        ) : null}
        {/* Head */}
        <circle cx="19" cy="21" r="14" fill={SKIN} stroke={INK} strokeWidth="2.2" />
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
  );
}

/** The winner's joyful face looks at the crowd; everyone else runs in profile. */
export default function Avatar({ player, className = "", expression = "neutral" }) {
  return (
    <span className={`avatar ${className}`}>
      {expression === "joy" ? (
        <FrontFace player={player} />
      ) : (
        <ProfileFace player={player} expression={expression} />
      )}
    </span>
  );
}
