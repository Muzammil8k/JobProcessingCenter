import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSimulationClock } from '../useSimulationClock';

describe('useSimulationClock custom hook', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not fire ticks initially when isRunning is false', () => {
    const onTick = vi.fn();
    const { result } = renderHook(() => useSimulationClock(1.0, onTick));

    expect(result.current.isRunning).toBe(false);
    
    // Fast-forward 10 seconds
    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(onTick).not.toHaveBeenCalled();
  });

  it('should fire tick every 1000ms when speed is 1.0x', () => {
    const onTick = vi.fn();
    const { result } = renderHook(() => useSimulationClock(1.0, onTick));

    act(() => {
      result.current.start();
    });

    expect(result.current.isRunning).toBe(true);

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(onTick).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onTick).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it('should fire tick every 500ms when speed is 2.0x', () => {
    const onTick = vi.fn();
    const { result } = renderHook(() => useSimulationClock(2.0, onTick));

    act(() => {
      result.current.start();
    });

    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(onTick).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onTick).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onTick).toHaveBeenCalledTimes(2);
  });

  it('should fire tick every 2000ms when speed is 0.5x', () => {
    const onTick = vi.fn();
    const { result } = renderHook(() => useSimulationClock(0.5, onTick));

    act(() => {
      result.current.start();
    });

    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(onTick).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onTick).toHaveBeenCalledTimes(1);
  });

  it('should clear interval and stop ticks on pause or stop', () => {
    const onTick = vi.fn();
    const { result } = renderHook(() => useSimulationClock(1.0, onTick));

    act(() => {
      result.current.start();
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onTick).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.pause();
    });
    expect(result.current.isRunning).toBe(false);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onTick).toHaveBeenCalledTimes(1); // Still 1

    act(() => {
      result.current.start();
    });
    expect(result.current.isRunning).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onTick).toHaveBeenCalledTimes(2);

    act(() => {
      result.current.stop();
    });
    expect(result.current.isRunning).toBe(false);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onTick).toHaveBeenCalledTimes(2); // Still 2
  });

  it('should adjust interval dynamically when speed multiplier changes', () => {
    const onTick = vi.fn();
    let speed = 1.0;
    const { result, rerender } = renderHook(() => useSimulationClock(speed, onTick));

    act(() => {
      result.current.start();
    });

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onTick).toHaveBeenCalledTimes(1);

    // Increase speed to 4.0x (delay = 250ms)
    speed = 4.0;
    rerender();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(onTick).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(onTick).toHaveBeenCalledTimes(3);
  });
});
