import { useEffect, useRef, useState } from 'react';

/**
 * Custom hook that runs a callback at a speed-controlled interval.
 * Automatically handles cleanup and scales delayMs based on the speed multiplier.
 */
export function useSimulationClock(
  speedMultiplier: number,
  onTick: () => void
) {
  const [isRunning, setIsRunning] = useState(false);
  const onTickRef = useRef(onTick);

  // Keep the callback ref updated so the interval always calls the latest logic
  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  // Handle interval creation and cleanup when running status or speed changes
  useEffect(() => {
    if (!isRunning) return;

    const delayMs = Math.round(1000 / speedMultiplier);
    const id = setInterval(() => {
      onTickRef.current();
    }, delayMs);

    return () => clearInterval(id);
  }, [isRunning, speedMultiplier]);

  const start = () => setIsRunning(true);
  const pause = () => setIsRunning(false);
  const stop = () => setIsRunning(false);

  return {
    isRunning,
    start,
    pause,
    stop,
  };
}
export type UseSimulationClockReturn = ReturnType<typeof useSimulationClock>;
