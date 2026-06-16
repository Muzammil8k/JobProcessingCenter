import React from 'react';
import { useSimulationStore } from '../store/simulationStore';

export const QuantumInput: React.FC = () => {
  const { algorithmConfig, status, fieldErrors, setAlgorithmConfig } =
    useSimulationStore();

  if (algorithmConfig.algorithmId !== 'RoundRobin') {
    return null;
  }

  const isIdle = status === 'idle';
  const quantumError = fieldErrors['timeQuantum'];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const parsed = value === '' ? ('' as any) : Number(value);
    setAlgorithmConfig({
      ...algorithmConfig,
      timeQuantum: parsed,
    });
  };

  return (
    <div className="flex flex-col gap-1.5 w-full sm:w-auto">
      <label
        htmlFor="time-quantum-input"
        className="text-xs font-semibold text-slate-400 uppercase tracking-wider"
      >
        Time Quantum
      </label>
      <input
        id="time-quantum-input"
        type="number"
        value={algorithmConfig.timeQuantum ?? ''}
        onChange={handleChange}
        disabled={!isIdle}
        min="1"
        placeholder="Enter quantum"
        className={`w-full sm:w-32 px-3 py-1.5 text-sm bg-slate-950/40 text-slate-100 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
          quantumError
            ? 'border-red-500/70 focus:ring-red-500/50'
            : 'border-slate-700 focus:ring-indigo-500/50 focus:border-indigo-500'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      />
      {quantumError && (
        <span
          id="quantum-error-message"
          role="alert"
          className="text-xs text-red-400 font-medium"
        >
          {quantumError}
        </span>
      )}
    </div>
  );
};
