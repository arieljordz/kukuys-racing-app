import React, { useEffect, useRef, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import { toast } from "react-toastify";

const loadPlayers = () => {
  const storedNames = localStorage.getItem("playerNames");

  // List of available avatar filenames (without extension)
  const availableAvatars = [
    "abat",
    "armel",
    "bossku",
    "etet",
    "gabbi",
    "jau",
    "jing",
    "jwl",
    "karl",
    "kokz",
    "palos",
    "yowe",
  ];

  if (storedNames) {
    try {
      const validStoredNames = JSON.parse(storedNames);

      return validStoredNames.map((name, index) => {
        const lowerCaseName = name.toLowerCase().replace(/\s/g, "");
        const avatarFile = availableAvatars.includes(lowerCaseName)
          ? `/avatars/${lowerCaseName}.png`
          : "/avatars/KukuysLogo.png";

        return {
          id: index + 1,
          name: name,
          color: [
            "primary",
            "success",
            "danger",
            "warning",
            "info",
            "dark",
            "secondary",
          ][index % 7],
          avatar: avatarFile,
        };
      });
    } catch (error) {
      console.error("Error parsing stored names:", error);
    }
  }

  return [];
};

const KukuysRace = ({ refreshKey }) => {
  const [players, setPlayers] = useState(loadPlayers());
  const [positions, setPositions] = useState({});
  const [isRunning, setIsRunning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [raceDuration, setRaceDuration] = useState(
    localStorage.getItem("raceTimer") || 30
  );
  const [timeLeft, setTimeLeft] = useState(raceDuration);

  const raceInterval = useRef(null);
  const timerInterval = useRef(null);
  const quackRef = useRef(null);
  const cheerRef = useRef(null);
  const bgMusicRef = useRef(null);
  const applauseRef = useRef(null);

  useEffect(() => {
    const newPositions = {};
    players.forEach((p) => {
      newPositions[p.id] = 0;
    });
    setPositions(newPositions);
  }, [players]);

  useEffect(() => {
    resetRace();
  }, []);

  useEffect(() => {
    const updatedPlayers = loadPlayers();
    setPlayers(updatedPlayers);

    const newTimer = Number(localStorage.getItem("raceTimer")) || 30;

    setRaceDuration(newTimer);
    setTimeLeft(newTimer);

    // Reset race with new timer
    const startPos = {};
    updatedPlayers.forEach((p, i) => {
      startPos[p.id] = 0;
    });
    setPositions(startPos);
    setWinner(null);
    setIsRunning(false);
    clearInterval(raceInterval.current);
    clearInterval(timerInterval.current);
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
      bgMusicRef.current.currentTime = 0;
    }

    console.log("Timer and players updated:", newTimer);
  }, [refreshKey]);

  useEffect(() => {
    if (isRunning) {
      setTimeLeft(raceDuration);
      bgMusicRef.current?.play();

      const totalDistance = 95; // Total distance to cover (95% of the race track)
      const totalTimeMs = raceDuration * 1000; // Convert race duration to milliseconds

      const totalIntervals = totalTimeMs / 200; // Each interval is 200ms

      raceInterval.current = setInterval(() => {
        setPositions((prev) => {
          const updated = { ...prev };
          let winnerId = null;

          players.forEach((p) => {
            const distancePerTick = totalDistance / totalIntervals;
            const randomSpeedFactor = Math.random() * 1.5 + 0.25; // Random speed factor
            const advancePerTick = distancePerTick * randomSpeedFactor;

            const newPos = updated[p.id] + advancePerTick;
            updated[p.id] = Math.min(newPos, totalDistance);

            if (updated[p.id] >= totalDistance && !winnerId) {
              winnerId = p.id;
            }

            quackRef.current && (quackRef.current.currentTime = 0);
            quackRef.current?.play();
          });

          if (winnerId) {
            clearInterval(raceInterval.current);
            clearInterval(timerInterval.current);
            endRace(winnerId);
          }

          return updated;
        });
      }, 200);

      timerInterval.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(raceInterval.current);
            clearInterval(timerInterval.current);
            endRace();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      clearInterval(raceInterval.current);
      clearInterval(timerInterval.current);
    };
  }, [isRunning, raceDuration, players]);

  useEffect(() => {
    if (winner) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }

    return () => document.body.classList.remove("modal-open");
  }, [winner]);

  const endRace = (winnerId = null) => {
    setIsRunning(false);
    bgMusicRef.current?.pause();

    if (!winnerId) {
      // If no player reached the finish line, determine the winner by the farthest player
      let maxDistance = -1;
      players.forEach((player) => {
        const pos = positions[player.id] || 0;
        if (pos > maxDistance) {
          maxDistance = pos;
          winnerId = player.id;
        }
      });
    }
    setTimeLeft(0);
    const player = players.find((p) => p.id === winnerId);

    // cheerRef.current && (cheerRef.current.currentTime = 0);
    // cheerRef.current?.play();

    setPositions((prev) => {
      const updated = { ...prev };
      updated[winnerId] = 95; // Ensure the winner's position is set to 95%
      return updated;
    });

    setWinner(player?.name);
    if (applauseRef.current) {
      applauseRef.current.currentTime = 0;
      applauseRef.current.play();
    }
    
  };

  const startRace = () => {
    console.log("players:", players);

    // Check if players is not empty
    if (players && players.length > 0) {
      if (!winner && raceDuration > 0) {
        resetRace();
        setIsRunning(true);
      }
    } else {
      toast.warning("No players available to start the race.");
    }
  };

  const stopRace = () => {
    setIsRunning(false);
    clearInterval(raceInterval.current);
    clearInterval(timerInterval.current);
    bgMusicRef.current?.pause();
  };

  const resetRace = () => {
    const startPos = {};
    players.forEach((p) => (startPos[p.id] = 0));
    setPositions(startPos);
    setWinner(null);
    setIsRunning(false);
    setTimeLeft(raceDuration);
    clearInterval(raceInterval.current);
    clearInterval(timerInterval.current);
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
      bgMusicRef.current.currentTime = 0;
    }
  };

  return (
    <>
      <div className="container-fluid pt-3 px-4">
        <h2 className="text-center mb-2">
          <img
            src="/avatars/KukuysLogo.png"
            alt="Kukuys"
            style={{
              width: "40px",
              height: "40px",
              marginRight: "10px",
              verticalAlign: "middle",
            }}
          />
          Kukuys Race
        </h2>

        <audio
          ref={quackRef}
          src="https://www.fesliyanstudios.com/play-mp3/387"
          preload="auto"
        />
        <audio
          ref={cheerRef}
          src="https://www.fesliyanstudios.com/play-mp3/6481"
          preload="auto"
        />
        <audio
          ref={bgMusicRef}
          src="/audio/silly-chicken.mp3"
          loop
          preload="auto"
        />

        <audio
          ref={applauseRef}
          src="/audio/applause-cheer.mp3"
          preload="auto"
        />

        <div className="text-center mb-3 fs-4 fw-bold text-primary">
          ⏱ Duration: {timeLeft}s
        </div>
        <div className="text-center mb-4">
          <button
            className="btn btn-success me-2"
            onClick={startRace}
            disabled={isRunning || timeLeft === 0}
          >
            Start
          </button>
          <button
            className="btn btn-warning me-2"
            onClick={stopRace}
            disabled={!isRunning}
          >
            Stop
          </button>
          <button className="btn btn-danger" onClick={resetRace}>
            Reset
          </button>
        </div>
        <div
          className={`race-track position-relative border rounded p-3 bg-light ${
            isRunning ? "marquee-track" : ""
          }`}
          style={{
            height: `${players.length * 50}px`,
            width: "100%",
            overflow: "hidden",
            backgroundImage: "url('/images/racetrack.jpg')",
            backgroundRepeat: "repeat-x", // repeat horizontally
            backgroundSize: "auto 100%", // full height, auto width
            backgroundPosition: "0 0", // start from top-left
          }}
        >
          {/* Finish Line */}
          <div
            className="finish-line position-absolute"
            style={{
              left: "95%",
              top: "10px",
              height: "100%",
              width: "5px",
              backgroundImage:
                "linear-gradient(to bottom, black 50%, white 50%)",
              backgroundSize: "100% 10px", // Adjusts the stripe thickness and pattern repeat
            }}
          >
            <span className="position-absolute top-0 start-0 translate-middle text-danger fw-bold">
              🏁
            </span>
          </div>
          {players.map((player, idx) => (
            <div
              key={player.id}
              className="duck bounce position-absolute d-flex align-items-center"
              style={{
                top: `${idx * 45 + 10}px`,
                left: `${positions[player.id]}%`,
                transition: "left 0.2s ease-out",
              }}
            >
              <img
                src={player.avatar} // Should be like "/avatars/duck.png"
                alt={player.name}
                style={{
                  width: "40px",
                  height: "40px",
                  objectFit: "cover",
                  borderRadius: "50%",
                  border: `2px solid var(--bs-${player.color})`,
                }}
              />
              <span className="ms-2 fw-bold text-capitalize">
                {player.name}
              </span>
            </div>
          ))}
        </div>

        {/* Winner Modal */}
        {winner && (
          <div
            className="modal fade show"
            tabIndex="-1"
            role="dialog"
            style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content p-4">
                <div className="modal-body text-center">
                  <h4 className="mb-4 text-success fw-bold">🏁 Winner!</h4>

                  <img
                    src={
                      players.find((p) => p.name === winner)?.avatar ||
                      "/avatars/KukuysLogo.png"
                    }
                    alt="Winner Avatar"
                    className={`rounded-circle bounce mx-auto d-block mb-3 border border-4 border-${
                      players.find((p) => p.name === winner)?.color || "primary"
                    }`}
                    style={{
                      width: "30vw",
                      maxWidth: "150px",
                      height: "auto",
                      objectFit: "cover",
                    }}
                  />

                  <h5 className="fw-bold text-primary">{winner}</h5>

                  <button
                    className="btn btn-outline-primary mt-4"
                    onClick={() => setWinner(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default KukuysRace;
