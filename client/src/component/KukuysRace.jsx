import React, { useEffect, useRef, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import NavigationBar from "./NavigationBar";

// Function to load players from localStorage
const loadPlayers = () => {
  const storedNames = localStorage.getItem("playerNames");
  if (storedNames) {
    try {
      const validStoredNames = JSON.parse(storedNames);
      return validStoredNames.map((name, index) => ({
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
        // avatar: ["🦆", "🟢", "🔴", "🟡", "🐱", "🦄", "🐶"][index % 7],
        avatar: [
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
          "/avatars/KukuysLogo.png",
        ][index % 7],
      }));
    } catch (error) {
      console.error("Error parsing stored names:", error);
    }
  }
  return [];
};

const KukuysRace = () => {
  const [players, setPlayers] = useState(loadPlayers()); // Initialize players based on localStorage
  const [positions, setPositions] = useState({});
  const [isRunning, setIsRunning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [raceDuration, setRaceDuration] = useState(10);
  const [timeLeft, setTimeLeft] = useState(null);

  const raceInterval = useRef(null);
  const timerInterval = useRef(null);
  const quackRef = useRef(null);
  const cheerRef = useRef(null);
  const bgMusicRef = useRef(null);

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

  const handleStorageChange = () => {
    const updatedPlayers = loadPlayers(); // Load updated players
    setPlayers(updatedPlayers); // Update state with the new players
  };

  // Listen for changes to localStorage (storage event) to update players
  useEffect(() => {
    window.addEventListener("storage", handleStorageChange); // Add event listener for localStorage changes

    return () => {
      window.removeEventListener("storage", handleStorageChange); // Cleanup on unmount
    };
  }, []);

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

    const player = players.find((p) => p.id === winnerId);
    setWinner(player?.name);

    cheerRef.current && (cheerRef.current.currentTime = 0);
    cheerRef.current?.play();

    setPositions((prev) => {
      const updated = { ...prev };
      updated[winnerId] = 95; // Ensure the winner's position is set to 95%
      return updated;
    });
  };

  const startRace = () => {
    if (!winner && raceDuration > 0) {
      resetRace();
      setIsRunning(true);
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
    setTimeLeft(null);
    clearInterval(raceInterval.current);
    clearInterval(timerInterval.current);
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
      bgMusicRef.current.currentTime = 0;
    }
  };

  return (
    <>
      <NavigationBar handleStorageChange={handleStorageChange} />
      <div className="container-fluid py-5 px-4">
        <h2 className="text-center mb-4">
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
          src="https://www.fesliyanstudios.com/play-mp3/1303" // Replace with your desired happy music URL
          loop
          preload="auto"
        />

        <div className="text-center mb-3">
          <label className="form-label fw-bold me-2">
            Race Timer (seconds):
          </label>
          <input
            type="number"
            value={raceDuration}
            onChange={(e) => setRaceDuration(Number(e.target.value))}
            min="5"
            max="300"
            className="form-control d-inline-block"
            style={{ width: "100px" }}
            disabled={isRunning}
          />
        </div>

        <div className="text-center mb-4">
          <button
            className="btn btn-success me-2"
            onClick={startRace}
            disabled={isRunning || winner}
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

        {isRunning && (
          <div className="text-center mb-3 fs-4 fw-bold text-primary">
            ⏱ Time Left: {timeLeft}s
          </div>
        )}

        {winner && (
          <div className="alert alert-info text-center fw-bold">
            🎉 {winner} wins the race!
          </div>
        )}

        <div
          className="race-track position-relative border rounded p-3 bg-light"
          style={{
            height: `${players.length * 50}px`, // Adjust the height based on the number of players
            width: "100%",
            overflow: "hidden",
          }}
        >
          {players.map((player, idx) => (
            <div
              key={player.id}
              className="duck position-absolute d-flex align-items-center"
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

          {/* Finish Line */}
          <div
            className="finish-line position-absolute border-start border-danger"
            style={{ left: "95%", top: "10px", height: "100%", width: "5px" }}
          >
            <span className="position-absolute top-0 start-0 translate-middle text-danger fw-bold">
              🏁
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default KukuysRace;
