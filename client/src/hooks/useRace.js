import { useCallback, useEffect, useRef, useState } from "react";
import {
  createRacePlan,
  planRunout,
  positionAt,
  packFinalSpeed,
  packPositionAt,
  runoutEase,
  runoutPositionAt,
  speedRatioAt,
  standingsAt,
} from "../lib/raceEngine";

const COUNT_STEPS = [3, 2, 1, "GO"];
const COUNT_STEP_MS = 800;
const UI_REFRESH_MS = 100; // React state updates (timer text, board) at 10 Hz
const OVERTAKE_GRACE = 0.06; // ignore lead changes in the first moments
// Finish line geometry: past the line there is just enough room for the winner
// to run fully through it and stop (FINISH_ROOM_RACERS racer widths plus
// padding), so the race gets as much of the lane as possible. A racer
// "crosses" when their chest, CHEST of their width back from the nose, is on
// the line.
const FINISH_ROOM_RACERS = 1.15;
const CHEST = 0.3;
const EDGE_PAD = 4; // px kept clear at the right edge and past the line
export const RUNOUT_MS = 1300; // slow-down after the winner crosses
// The checkerboard lawn scrolls back at the pack's pace, the same in every
// lane. Squares are as wide as the lane is tall, but at least MIN_SQUARE px.
const TURF_SPEED = 1.2;
const MIN_SQUARE = 40;
// Average footfalls per second over a race, whatever the timer. Stride
// length is derived from track length and race duration so legs never crawl.
const CADENCE = 6;
const FINAL_STRETCH_MS = 5000;
// Dust kicks up behind a racer running clearly faster than the pack: it starts
// at DUST_ON × the pack's pace and stops below DUST_OFF (so it doesn't
// flicker), and is thickest at DUST_FULL. One puff per footfall.
const DUST_ON = 1.2;
const DUST_OFF = 1.15;
const DUST_FULL = 2.2;
const DUST_PER_LANE = 6; // most puffs in the air in one lane
const BACK_FOOT = 0.3; // where the back foot lands, as a share of racer width
const reducedMotion =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

/**
 * Drives a race. Racer positions are written straight to the DOM every
 * animation frame (transform only), so React re-renders only for the HUD.
 *
 * Phases: idle → countdown → running ⇄ paused → finishing → finished.
 * "finishing" is the run-out: the winner has crossed the line when the timer
 * hit zero (onCross), and the field is slowing to a stop (then onFinish).
 */
export function useRace({
  players,
  durationSec,
  onCount,
  onGo,
  onOvertake,
  onStep,
  onFinalStretch,
  onCross,
  onFinish,
}) {
  const [phase, setPhase] = useState("idle");
  const [count, setCount] = useState(null);
  const [timeLeft, setTimeLeft] = useState(durationSec);
  const [standings, setStandings] = useState([]);
  const [result, setResult] = useState(null);

  const playersRef = useRef(players);
  const durationRef = useRef(durationSec * 1000);
  const planRef = useRef(null);
  const elapsedRef = useRef(0);
  const startedAtRef = useRef(0);
  const rafRef = useRef(0);
  const timersRef = useRef([]);
  const tRef = useRef(0);
  const leaderRef = useRef(null);
  const lastUiRef = useRef(0);
  const stepRef = useRef(0);
  const finalRef = useRef(false);

  const runoutRef = useRef(null); // resting positions once the winner crosses
  const crossedAtRef = useRef(0);

  const racerEls = useRef(new Map());
  const turfEls = useRef(new Map());
  const refCallbacks = useRef(new Map());
  const runElRef = useRef(null);
  const runRef = useRef(0);
  const overrunRef = useRef({ min: 0, max: 0 });
  const racerWRef = useRef(0);
  const squareRef = useRef(MIN_SQUARE);
  const dustRef = useRef(new Map()); // id → { on, step }
  const strideRef = useRef(20);
  const observerRef = useRef(null);
  const progressRef = useRef(null);

  const callbacks = useRef({});
  useEffect(() => {
    callbacks.current = {
      onCount,
      onGo,
      onOvertake,
      onStep,
      onFinalStretch,
      onCross,
      onFinish,
    };
  });

  // ---- painting -----------------------------------------------------------

  /** Distance (track lengths, line at 1) of a racer at the current moment. */
  const distanceOf = useCallback((id) => {
    const plan = planRef.current;
    if (!plan?.tracks[id]) return 0;
    if (runoutRef.current) {
      return runoutPositionAt(plan, runoutRef.current.ends, id, runoutRef.current.u);
    }
    return positionAt(plan, id, tRef.current);
  }, []);

  /**
   * How far the lawn has scrolled (track lengths): the pack's shared pace,
   * then easing to a stop with the run-out, so every lane moves as one.
   */
  const lawnDistance = useCallback(() => {
    if (!planRef.current) return 0;
    const runout = runoutRef.current;
    if (!runout) return packPositionAt(tRef.current);
    // The pack's end speed carried through the run-out's ease-out.
    const extra = (packFinalSpeed() * (RUNOUT_MS / durationRef.current)) / 2;
    return 1 + extra * runoutEase(runout.u);
  }, []);

  const paintRacers = useCallback(() => {
    const run = runRef.current;
    const stride = Math.max(
      2,
      run / ((durationRef.current / 1000) * CADENCE)
    );
    strideRef.current = stride;
    racerEls.current.forEach((el, id) => {
      const px = distanceOf(id) * run;
      el.style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
      // Stride phase (radians) drives the stickman's run cycle in CSS.
      el.style.setProperty("--ph", ((px / stride) * Math.PI).toFixed(3));
    });
    // One lawn: every lane's grass slides back by the same amount.
    // The pattern repeats every two squares (light + dark).
    const off = (lawnDistance() * run * TURF_SPEED) % (2 * squareRef.current);
    const transform = `translate3d(${(-off).toFixed(2)}px,0,0)`;
    turfEls.current.forEach((turf) => {
      turf.style.transform = transform;
    });
  }, [distanceOf, lawnDistance]);

  const paint = useCallback(
    (t) => {
      tRef.current = t;
      paintRacers();
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${1 - t})`;
      }
    },
    [paintRacers]
  );

  const paintRunout = useCallback(
    (u) => {
      if (runoutRef.current) runoutRef.current.u = u;
      paintRacers();
    },
    [paintRacers]
  );

  const measure = useCallback(() => {
    const runEl = runElRef.current;
    if (!runEl) return;
    const first = racerEls.current.values().next().value;
    const racerW = first ? first.offsetWidth : 0;
    racerWRef.current = racerW;
    const width = runEl.clientWidth;
    const room = racerW * FINISH_ROOM_RACERS + EDGE_PAD * 2;
    const lineX = Math.round(Math.max(0, width - room));
    // At distance 1 the racer's chest is on the line.
    const run = Math.max(1, lineX - (1 - CHEST) * racerW);
    runRef.current = run;
    // The winner comes to rest in the middle of the room past the line:
    // whole body through it, clear of the lane's end.
    const restLeft = lineX + (width - lineX - racerW) / 2;
    const rest = Math.max(0, restLeft / run - 1);
    overrunRef.current = { min: rest, max: rest };
    const square = Math.max(MIN_SQUARE, Math.round(runEl.clientHeight));
    squareRef.current = square;
    const track = runEl.closest(".track");
    track?.style.setProperty("--finish-x", `${lineX}px`);
    track?.style.setProperty("--sq", `${square}px`);
    paintRacers();
  }, [paintRacers]);

  const observer = useCallback(() => {
    if (!observerRef.current && typeof ResizeObserver !== "undefined") {
      observerRef.current = new ResizeObserver(() => measure());
    }
    return observerRef.current;
  }, [measure]);

  /** Callback ref for the first lane's run area (used to measure travel). */
  const registerRun = useCallback(
    (el) => {
      if (!el) return;
      runElRef.current = el;
      observer()?.observe(el);
      measure();
      return () => {
        observer()?.unobserve(el);
        if (runElRef.current === el) runElRef.current = null;
      };
    },
    [observer, measure]
  );

  /** Stable callback ref per racer id. */
  const registerRacer = useCallback(
    (id) => {
      let cb = refCallbacks.current.get(id);
      if (!cb) {
        cb = (el) => {
          if (!el) return;
          racerEls.current.set(id, el);
          const turf = el.parentElement?.querySelector(".lane-turf");
          if (turf) turfEls.current.set(id, turf);
          observer()?.observe(el);
          measure();
          return () => {
            observer()?.unobserve(el);
            if (racerEls.current.get(id) === el) {
              racerEls.current.delete(id);
              turfEls.current.delete(id);
            }
          };
        };
        refCallbacks.current.set(id, cb);
      }
      return cb;
    },
    [observer, measure]
  );

  // ---- lifecycle ----------------------------------------------------------

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  /** Run-out: the field slows to a stop past the line, then the race ends. */
  const runout = useCallback(() => {
    const tick = (now) => {
      const plan = planRef.current;
      if (!plan || !runoutRef.current) return;
      const u = Math.min(1, (now - crossedAtRef.current) / RUNOUT_MS);
      paintRunout(u);

      // Footsteps carry on with the winner's stride, fading as they slow.
      const px = distanceOf(plan.winnerId) * runRef.current;
      const step = Math.floor(px / strideRef.current);
      if (step > stepRef.current) {
        stepRef.current = step;
        callbacks.current.onStep?.(1 - u);
      }

      if (u >= 1) {
        setPhase("finished");
        callbacks.current.onFinish?.(plan);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [paintRunout, distanceOf]);

  /** The timer hit zero: the winner's chest is on the line. */
  const cross = useCallback(
    (now) => {
      const plan = planRef.current;
      elapsedRef.current = durationRef.current;
      paint(1);
      const { min, max } = overrunRef.current;
      runoutRef.current = {
        u: 0,
        ends: planRunout(plan, {
          durationSec: durationRef.current / 1000,
          runoutSec: RUNOUT_MS / 1000,
          minOverrun: min,
          maxOverrun: max,
        }),
      };
      crossedAtRef.current = now;
      setTimeLeft(0);
      setStandings(plan.finishOrder.slice(0, 5));
      setResult({ winnerId: plan.winnerId, finishOrder: plan.finishOrder });
      setPhase("finishing");
      callbacks.current.onCross?.(plan);
      runout();
    },
    [paint, runout]
  );

  /** Puffs of dust behind racers running clearly faster than the pack. */
  const kickDust = useCallback((t) => {
    const plan = planRef.current;
    if (!plan || reducedMotion?.matches) return;
    const run = runRef.current;
    const stride = strideRef.current;
    racerEls.current.forEach((el, id) => {
      let state = dustRef.current.get(id);
      if (!state) {
        state = { on: false, step: 0 };
        dustRef.current.set(id, state);
      }
      const ratio = speedRatioAt(plan, id, t);
      state.on = ratio >= (state.on ? DUST_OFF : DUST_ON);

      const px = positionAt(plan, id, t) * run;
      const step = Math.floor(px / stride);
      if (step <= state.step) return;
      state.step = step;
      if (!state.on) return;

      const lane = el.parentElement;
      if (!lane || lane.getElementsByClassName("dust").length >= DUST_PER_LANE) return;
      const power = Math.min(1, Math.max(0, (ratio - DUST_OFF) / (DUST_FULL - DUST_OFF)));
      const puff = document.createElement("span");
      puff.className = "dust";
      puff.style.left = `${(px + racerWRef.current * BACK_FOOT).toFixed(1)}px`;
      puff.style.setProperty("--power", power.toFixed(2));
      puff.style.setProperty("--rise", `${(-30 - Math.random() * 40).toFixed(0)}%`);
      puff.addEventListener("animationend", () => puff.remove(), { once: true });
      lane.insertBefore(puff, el); // behind the racer
    });
  }, []);

  const clearDust = () => {
    dustRef.current.clear();
    runElRef.current
      ?.closest(".track")
      ?.querySelectorAll(".dust")
      .forEach((n) => n.remove());
  };

  const loop = useCallback(() => {
    const tick = (now) => {
      const plan = planRef.current;
      if (!plan) return;
      const elapsed = elapsedRef.current + (now - startedAtRef.current);
      const t = Math.min(1, elapsed / durationRef.current);
      paint(t);

      if (t >= 1) {
        cross(now);
        return;
      }
      kickDust(t);

      // Lead changes → overtake callback (sound).
      let leader = null;
      let best = -1;
      for (const id in plan.tracks) {
        const p = positionAt(plan, id, t);
        if (p > best) {
          best = p;
          leader = id;
        }
      }
      if (t > OVERTAKE_GRACE && leaderRef.current && leader !== leaderRef.current) {
        callbacks.current.onOvertake?.(leader);
      }
      leaderRef.current = leader;

      // One footstep sound per footfall of the leader.
      const step = Math.floor((best * runRef.current) / strideRef.current);
      if (step > stepRef.current) {
        stepRef.current = step;
        callbacks.current.onStep?.();
      }

      if (!finalRef.current && durationRef.current - elapsed <= FINAL_STRETCH_MS) {
        finalRef.current = true;
        callbacks.current.onFinalStretch?.();
      }

      if (now - lastUiRef.current >= UI_REFRESH_MS) {
        lastUiRef.current = now;
        setTimeLeft(Math.ceil((durationRef.current - elapsed) / 1000));
        setStandings(standingsAt(plan, t).slice(0, 5));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [paint, cross, kickDust]);

  const reset = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    clearTimers();
    clearDust();
    planRef.current = null;
    runoutRef.current = null;
    elapsedRef.current = 0;
    leaderRef.current = null;
    stepRef.current = 0;
    finalRef.current = false;
    paint(0);
    setPhase("idle");
    setCount(null);
    setTimeLeft(Math.round(durationRef.current / 1000));
    setStandings([]);
    setResult(null);
  }, [paint]);

  const start = useCallback(() => {
    const list = playersRef.current;
    if (!list.length) return false;
    cancelAnimationFrame(rafRef.current);
    clearTimers();
    clearDust();

    planRef.current = createRacePlan(list);
    runoutRef.current = null;
    elapsedRef.current = 0;
    leaderRef.current = null;
    stepRef.current = 0;
    finalRef.current = false;
    paint(0);
    setResult(null);
    setStandings([]);
    setTimeLeft(Math.round(durationRef.current / 1000));
    setPhase("countdown");

    COUNT_STEPS.forEach((c, i) => {
      timersRef.current.push(
        setTimeout(() => {
          setCount(c);
          callbacks.current.onCount?.(c);
          if (c === "GO") {
            setPhase("running");
            startedAtRef.current = performance.now();
            lastUiRef.current = 0;
            callbacks.current.onGo?.();
            loop();
          }
        }, i * COUNT_STEP_MS)
      );
    });
    timersRef.current.push(
      setTimeout(() => setCount(null), COUNT_STEPS.length * COUNT_STEP_MS)
    );
    return true;
  }, [paint, loop]);

  const pause = useCallback(() => {
    if (!planRef.current || runoutRef.current) return;
    cancelAnimationFrame(rafRef.current);
    elapsedRef.current += performance.now() - startedAtRef.current;
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    if (!planRef.current || runoutRef.current) return;
    startedAtRef.current = performance.now();
    setPhase("running");
    loop();
  }, [loop]);

  // New racers or a new timer always abandon the current race.
  useEffect(() => {
    playersRef.current = players;
    durationRef.current = durationSec * 1000;
    reset();
  }, [players, durationSec, reset]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      clearTimers();
    },
    []
  );

  return {
    phase,
    count,
    timeLeft,
    standings,
    result,
    start,
    pause,
    resume,
    reset,
    registerRacer,
    registerRun,
    progressRef,
  };
}
