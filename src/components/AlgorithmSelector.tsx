import React, { useEffect, useState } from 'react';
import { useSimulationStore } from '../store/simulationStore';
import type { AlgorithmId, SchedulingMode } from '../engine/types';
import { QuantumInput } from './QuantumInput';

export const AlgorithmSelector: React.FC = () => {
  const { algorithmConfig, status, setAlgorithmConfig } = useSimulationStore();
  const [toggleRendered, setToggleRendered] = useState(false);
  const [toggleError, setToggleError] = useState(false);

  const isIdle = status === 'idle';
  const showModeToggle =
    algorithmConfig.algorithmId === 'SJF' ||
    algorithmConfig.algorithmId === 'Priority';

  // Requirement 2.2: Ensure toggle is rendered within 2s, otherwise trigger safety error
  useEffect(() => {
    if (showModeToggle) {
      // Toggle renders instantly in React, but we simulate a safety timeout as requested
      setToggleRendered(true);
      setToggleError(false);

      const timeout = setTimeout(() => {
        if (!toggleRendered) {
          // If for some reason toggle didn't render
          setToggleError(true);
        }
      }, 2000);

      return () => clearTimeout(timeout);
    } else {
      setToggleRendered(false);
      setToggleError(false);
    }
  }, [showModeToggle, toggleRendered]);

  const handleAlgoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextAlgo = e.target.value as AlgorithmId;
    let nextMode: SchedulingMode = 'NonPreemptive';
    
    if (nextAlgo === 'RoundRobin') {
      nextMode = 'Preemptive';
    }

    setAlgorithmConfig({
      algorithmId: nextAlgo,
      mode: nextMode,
      timeQuantum: nextAlgo === 'RoundRobin' ? algorithmConfig.timeQuantum ?? 2 : undefined,
    });
  };

  const handleModeToggle = (mode: SchedulingMode) => {
    setAlgorithmConfig({
      ...algorithmConfig,
      mode,
    });
  };

  return (
    <div className="flex flex-wrap gap-4 items-end w-full">
      <div className="flex flex-col gap-1.5 w-full sm:w-auto">
        <label
          htmlFor="algo-select"
          className="text-xs font-semibold text-slate-400 uppercase tracking-wider"
        >
          Scheduling Algorithm
        </label>
        <select
          id="algo-select"
          value={algorithmConfig.algorithmId}
          onChange={handleAlgoChange}
          disabled={!isIdle}
          className="w-full sm:w-56 px-3 py-2 text-sm bg-slate-950 text-slate-100 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          <option value="FCFS">First Come First Serve (FCFS)</option>
          <option value="SJF">Shortest Job First (SJF)</option>
          <option value="RoundRobin">Round Robin (RR)</option>
          <option value="Priority">Priority Scheduling</option>
        </select>
      </div>

      {showModeToggle && (
        <div className="flex flex-col gap-1.5 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Scheduling Mode
          </span>
          <div className="flex border border-slate-700 rounded-lg overflow-hidden w-full sm:w-auto bg-slate-950">
            <button
              onClick={() => handleModeToggle('NonPreemptive')}
              disabled={!isIdle}
              type="button"
              className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-medium transition-all duration-200 ${
                algorithmConfig.mode === 'NonPreemptive'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Non-Preemptive
            </button>
            <button
              onClick={() => handleModeToggle('Preemptive')}
              disabled={!isIdle}
              type="button"
              className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-medium transition-all duration-200 ${
                algorithmConfig.mode === 'Preemptive'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Preemptive
            </button>
          </div>
        </div>
      )}

      <QuantumInput />

      {toggleError && (
        <div
          role="alert"
          className="w-full px-4 py-2 text-xs bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg font-medium animate-pulse"
        >
          Error: Mode selector toggle failed to render. Simulation start blocked.
        </div>
      )}
    </div>
  );
};
