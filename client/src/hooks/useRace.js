import { useCallback, useEffect, useRef, useState } from "react";
import { createRacePlan, positionAt, standingsAt } from "../lib/raceEngine";

const COUNT_STEPS = [3, 2, 1, "GO"];
const COUNT_STEP_MS = 800;
const UI_REFRESH_MS = 100; // React state updates (timer text, board) at 10 Hz
const FINISH_INSET = 6; // px the racer's nose pokes into the finish strip
const OVERTAKE_GRACE = 0.06; // ignore lead changes in the first moments
// Average footfalls per second over a race, whatever the timer. Stride
// length is derived from track length and race duration so legs never crawl.
const CADENCE = 6;
const FINAL_STRETCH_MS = 5000;

/**
 * Drives a race. Racer positions are written straight to the DOM every
 * animation frame (transform only), so React re-renders only for the HUD.
 *
 * Phases: idle → countdown → running ⇄ paused → finished.
 */
export function useRace({
  players,
  durationSec,
  onCount,
  onGo,
  onOvertake,
  onStep,
  onFinalStretch,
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

  const racerEls = useRef(new Map());
  const refCallbacks = useRef(new Map());
  const runElRef = useRef(null);
  const runRef = useRef(0);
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
      onFinish,
    };
  });

  // ---- painting -----------------------------------------------------------

  const paint = useCallback((t) => {
    tRef.current = t;
    const plan = planRef.current;
    const run = runRef.current;
    const stride = Math.max(
      2,
      run / ((durationRef.current / 1000) * CADENCE)
    );
    strideRef.current = stride;
    racerEls.current.forEach((el, id) => {
      const p = plan?.tracks[id] ? positionAt(plan, id, t) : 0;
      const px = p * run;
      el.style.transform = `translate3d(${px.toFixed(2)}px,0,0)`;
      // Stride phase (radians) drives the stickman's run cycle in CSS.
      el.style.setProperty("--ph", ((px / stride) * Math.PI).toFixed(3));
    });
    if (progressRef.current) {
      progressRef.current.style.transform = `scaleX(${1 - t})`;
    }
  }, []);

  const measure = useCallback(() => {
    const runEl = runElRef.current;
    if (!runEl) return;
    const first = racerEls.current.values().next().value;
    const racerW = first ? first.offsetWidth : 0;
    runRef.current = Math.max(0, runEl.clientWidth - racerW - FINISH_INSET);
    paint(tRef.current);
  }, [paint]);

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
          observer()?.observe(el);
          measure();
          return () => {
            observer()?.unobserve(el);
            if (racerEls.current.get(id) === el) racerEls.current.delete(id);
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

  const finish = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const plan = planRef.current;
    elapsedRef.current = durationRef.current;
    paint(1);
    setTimeLeft(0);
    setStandings(plan.finishOrder.slice(0, 5));
    setResult({ winnerId: plan.winnerId, finishOrder: plan.finishOrder });
    setPhase("finished");
    callbacks.current.onFinish?.(plan);
  }, [paint]);

  const loop = useCallback(() => {
    const tick = (now) => {
      const plan = planRef.current;
      if (!plan) return;
      const elapsed = elapsedRef.current + (now - startedAtRef.current);
      const t = Math.min(1, elapsed / durationRef.current);
      paint(t);

      if (t >= 1) {
        finish();
        return;
      }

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
  }, [paint, finish]);

  const reset = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    clearTimers();
    planRef.current = null;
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

    planRef.current = createRacePlan(list);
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
    if (!planRef.current) return;
    cancelAnimationFrame(rafRef.current);
    elapsedRef.current += performance.now() - startedAtRef.current;
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    if (!planRef.current) return;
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
