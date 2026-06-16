import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { ErrorBanner } from './ErrorBanner';

export const SimulationControlBar: React.FC = () => {
  const {
    status,
    speed,
    error,
    currentTick,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stepSimulation,
    stepBackward,
    resetSimulation,
    setSpeed,
    dismissError,
  } = useSimulationStore();

  const isIdle = status === 'idle';
  const isRunning = status === 'running';
  const isPaused = status === 'paused';

  return (
    <div className="flex flex-col gap-4 w-full">
      {error && <ErrorBanner message={error} onDismiss={dismissError} />}

      <div className="flex flex-col bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-5 shadow-xl transition-all duration-300 gap-4">
        {/* Playback Controls */}
        <div className="flex flex-wrap gap-2.5 w-full">
          <button
            onClick={startSimulation}
            disabled={!isIdle}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 active:bg-emerald-500/30 border border-emerald-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Start
          </button>
          
          <button
            onClick={pauseSimulation}
            disabled={!isRunning}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 active:bg-amber-500/30 border border-amber-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Pause
          </button>

          <button
            onClick={resumeSimulation}
            disabled={!isPaused}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 active:bg-indigo-500/30 border border-indigo-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Resume
          </button>

          <button
            onClick={stepBackward}
            disabled={!(isPaused || status === 'complete') || !currentTick || currentTick.clock === 0}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 active:bg-blue-500/30 border border-blue-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Step Back
          </button>

          <button
            onClick={stepSimulation}
            disabled={!isPaused}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 active:bg-sky-500/30 border border-sky-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Step
          </button>

          <button
            onClick={resetSimulation}
            disabled={isIdle}
            type="button"
            className="px-4 py-2 text-sm font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 active:bg-rose-500/30 border border-rose-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Reset
          </button>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center justify-between border-t border-slate-700/40 pt-3.5 w-full">
          <label
            htmlFor="speed-select"
            className="text-sm font-semibold text-slate-300"
          >
            Simulation Speed
          </label>
          <select
            id="speed-select"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="px-3 py-1.5 text-sm bg-slate-950 text-slate-100 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 rounded-lg disabled:opacity-50 transition-all duration-200 w-40"
          >
            <option value="0.5">0.5x (Slow)</option>
            <option value="1">1.0x (Normal)</option>
            <option value="1.5">1.5x</option>
            <option value="2">2.0x (Fast)</option>
            <option value="3">3.0x</option>
            <option value="4">4.0x (Very Fast)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
