import "./Avatar.css";

export default function Avatar({ player, className = "", size }) {
  const style = { "--ring": player.color, ...(size ? { "--size": size } : {}) };
  return (
    <span className={`avatar ${className}`} style={style}>
      {player.avatar ? (
        <img src={player.avatar} alt="" draggable="false" />
      ) : (
        <span className="avatar-initials" style={{ background: player.color }}>
          {player.initials}
        </span>
      )}
    </span>
  );
}
