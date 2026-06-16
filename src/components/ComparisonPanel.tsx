import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { runComparison } from '../engine/comparisonRunner';
import type { AlgorithmId, AggregateMetrics } from '../engine/types';

export const ComparisonPanel: React.FC = () => {
  const { comparisonMode, processDefinitions, algorithmConfig, toggleComparisonMode } =
    useSimulationStore();

  const hasProcesses = processDefinitions.length > 0;

  // Compute results on the fly so they are always reactively in sync with edits
  let results: Record<AlgorithmId, AggregateMetrics> | null = null;
  if (comparisonMode && hasProcesses) {
    try {
      results = runComparison(processDefinitions, algorithmConfig.timeQuantum ?? 2);
    } catch (e) {
      // Fallback
    }
  }

  const handleToggle = () => {
    toggleComparisonMode();
  };

  if (!comparisonMode) {
    return (
      <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-100 mb-1">Algorithm Comparison</h2>
            <p className="text-sm text-slate-400">
              Run FCFS, SJF, RR, and Priority side by side to compare performance.
            </p>
          </div>
          <button
            onClick={handleToggle}
            type="button"
            className="px-5 py-2.5 text-sm font-semibold text-indigo-100 bg-indigo-650 hover:bg-indigo-600 active:bg-indigo-700 rounded-lg shadow-md transition-all duration-200"
          >
            Compare Algorithms
          </button>
        </div>
      </div>
    );
  }

  // Find the best algorithm ids
  const getBestAlgos = (metric: 'avgWaitingTime' | 'avgTurnaroundTime'): AlgorithmId[] => {
    if (!results) return [];
    const ids: AlgorithmId[] = ['FCFS', 'SJF', 'RoundRobin', 'Priority'];
    const minVal = Math.min(...ids.map((id) => results![id][metric]));
    return ids.filter((id) => results![id][metric] === minVal);
  };

  const bestWTList = results ? getBestAlgos('avgWaitingTime') : [];
  const bestTATList = results ? getBestAlgos('avgTurnaroundTime') : [];

  const algos: { id: AlgorithmId; label: string; modeDesc: string }[] = [
    { id: 'FCFS', label: 'FCFS', modeDesc: 'Non-Preemptive' },
    { id: 'SJF', label: 'SJF', modeDesc: 'Non-Preemptive' },
    { id: 'RoundRobin', label: 'Round Robin', modeDesc: 'Preemptive' },
    { id: 'Priority', label: 'Priority', modeDesc: 'Non-Preemptive' },
  ];

  // Find max value to scale chart bars
  let maxBarVal = 1;
  if (results) {
    algos.forEach(({ id }) => {
      const metrics = results![id];
      if (metrics.avgWaitingTime > maxBarVal) maxBarVal = metrics.avgWaitingTime;
      if (metrics.avgTurnaroundTime > maxBarVal) maxBarVal = metrics.avgTurnaroundTime;
    });
    // Add 15% buffer
    maxBarVal *= 1.15;
  }

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-700/50 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 mb-1 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            Comparison Analysis
          </h2>
          <p className="text-sm text-slate-400">
            Evaluating FCFS, SJF, Round Robin, and Priority on the current process set.
          </p>
        </div>
        <button
          onClick={handleToggle}
          type="button"
          className="px-4 py-2 text-sm font-semibold text-slate-300 bg-slate-750 hover:bg-slate-700 active:bg-slate-650 border border-slate-700 rounded-lg transition-all duration-200"
        >
          Exit Comparison
        </button>
      </div>

      {!hasProcesses ? (
        <div className="text-center py-12 border border-dashed border-slate-700 rounded-lg text-slate-500 italic text-sm">
          No processes defined. Exit comparison or add processes to analyze.
        </div>
      ) : !results ? (
        <div className="text-center py-12 text-slate-500 italic text-sm">
          Computing comparison metrics...
        </div>
      ) : (
        <>
          {/* Side-by-side Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-700/60 shadow-lg">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-800/80 text-slate-300 text-xs font-semibold uppercase tracking-wider border-b border-slate-700/80">
                  <th className="px-4 py-3 bg-slate-900/40 w-[200px]">Performance Metric</th>
                  {algos.map(({ id, label, modeDesc }) => {
                    const isBestWT = bestWTList.includes(id);
                    const isBestTAT = bestTATList.includes(id);
                    const highlight = isBestWT || isBestTAT;

                    return (
                      <th
                        key={id}
                        className={`px-4 py-3 text-center border-l border-slate-700/50 transition-all duration-300 ${
                          highlight
                            ? 'bg-indigo-500/10 text-indigo-200 font-bold border-x-2 border-t-2 border-indigo-500/60'
                            : ''
                        }`}
                      >
                        <div>{label}</div>
                        <div className="text-[10px] text-slate-400 font-normal lowercase italic mt-0.5">
                          {modeDesc}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50 text-sm text-slate-300">
                {/* Avg Waiting Time */}
                <tr className="hover:bg-slate-850/40 transition-colors duration-150">
                  <td className="px-4 py-3 font-medium bg-slate-900/20 text-slate-300">
                    Avg Waiting Time
                  </td>
                  {algos.map(({ id }) => {
                    const val = results![id].avgWaitingTime;
                    const isBest = bestWTList.includes(id);
                    return (
                      <td
                        key={id}
                        className={`px-4 py-3 text-center border-l border-slate-700/50 font-mono transition-all duration-300 ${
                          isBest
                            ? 'bg-indigo-500/20 text-indigo-300 font-bold border-x-2 border-indigo-500/60'
                            : ''
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center">
                          <span>{val.toFixed(2)}s</span>
                          {isBest && (
                            <span className="text-[9px] mt-0.5 px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full font-sans uppercase font-bold tracking-wide">
                              Best AWT
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Avg Turnaround Time */}
                <tr className="hover:bg-slate-850/40 transition-colors duration-150">
                  <td className="px-4 py-3 font-medium bg-slate-900/20 text-slate-300">
                    Avg Turnaround Time
                  </td>
                  {algos.map(({ id }) => {
                    const val = results![id].avgTurnaroundTime;
                    const isBest = bestTATList.includes(id);
                    return (
                      <td
                        key={id}
                        className={`px-4 py-3 text-center border-l border-slate-700/50 font-mono transition-all duration-300 ${
                          isBest
                            ? 'bg-indigo-500/20 text-indigo-300 font-bold border-x-2 border-indigo-500/60'
                            : ''
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center">
                          <span>{val.toFixed(2)}s</span>
                          {isBest && (
                            <span className="text-[9px] mt-0.5 px-1.5 py-0.2 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full font-sans uppercase font-bold tracking-wide">
                              Best TAT
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* CPU Utilization */}
                <tr className="hover:bg-slate-850/40 transition-colors duration-150">
                  <td className="px-4 py-3 font-medium bg-slate-900/20 text-slate-300">
                    CPU Utilization
                  </td>
                  {algos.map(({ id }) => {
                    const val = results![id].cpuUtilization;
                    const isBestWT = bestWTList.includes(id);
                    const isBestTAT = bestTATList.includes(id);
                    const highlight = isBestWT || isBestTAT;
                    return (
                      <td
                        key={id}
                        className={`px-4 py-3 text-center border-l border-slate-700/50 font-mono transition-all duration-300 ${
                          highlight
                            ? 'bg-indigo-500/10 text-slate-200 border-x-2 border-indigo-500/60'
                            : ''
                        }`}
                      >
                        {val.toFixed(1)}%
                      </td>
                    );
                  })}
                </tr>

                {/* Throughput */}
                <tr className="hover:bg-slate-850/40 transition-colors duration-150">
                  <td className="px-4 py-3 font-medium bg-slate-900/20 text-slate-300 border-b border-slate-700/60">
                    System Throughput
                  </td>
                  {algos.map(({ id }) => {
                    const val = results![id].throughput;
                    const isBestWT = bestWTList.includes(id);
                    const isBestTAT = bestTATList.includes(id);
                    const highlight = isBestWT || isBestTAT;
                    return (
                      <td
                        key={id}
                        className={`px-4 py-3 text-center border-l border-slate-700/50 font-mono transition-all duration-300 ${
                          highlight
                            ? 'bg-indigo-500/10 text-slate-200 border-x-2 border-b-2 border-indigo-500/60'
                            : ''
                        }`}
                      >
                        {val.toFixed(3)} p/s
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bar Chart Visualization */}
          <div className="bg-slate-900/30 border border-slate-700/50 rounded-xl p-5 shadow-inner">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-6">
              Average WT vs. Average TAT Chart
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
              {algos.map(({ id, label }) => {
                const wt = results![id].avgWaitingTime;
                const tat = results![id].avgTurnaroundTime;

                const wtHeight = `${Math.max((wt / maxBarVal) * 100, 4)}%`;
                const tatHeight = `${Math.max((tat / maxBarVal) * 100, 4)}%`;

                return (
                  <div key={id} className="flex flex-col items-center">
                    {/* The Chart Container */}
                    <div className="h-44 w-full flex items-end justify-center gap-3 border-b border-slate-700 pb-2 relative">
                      {/* WT Bar */}
                      <div className="flex flex-col items-center w-8 h-full justify-end group">
                        <span className="text-[10px] font-mono text-indigo-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {wt.toFixed(1)}
                        </span>
                        <div
                          className="w-full bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-sm shadow-md transition-all duration-550 hover:brightness-110"
                          style={{ height: wtHeight }}
                        />
                        <span className="text-[9px] text-slate-500 uppercase mt-1">AWT</span>
                      </div>

                      {/* TAT Bar */}
                      <div className="flex flex-col items-center w-8 h-full justify-end group">
                        <span className="text-[10px] font-mono text-emerald-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {tat.toFixed(1)}
                        </span>
                        <div
                          className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-sm shadow-md transition-all duration-550 hover:brightness-110"
                          style={{ height: tatHeight }}
                        />
                        <span className="text-[9px] text-slate-500 uppercase mt-1">ATAT</span>
                      </div>
                    </div>

                    {/* X-Axis label */}
                    <span className="text-xs font-bold text-slate-300 mt-2">{label}</span>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex justify-center gap-6 mt-6 border-t border-slate-800 pt-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-indigo-500 rounded-sm" />
                <span className="text-slate-400">Average Waiting Time (AWT)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-emerald-500 rounded-sm" />
                <span className="text-slate-400">Average Turnaround Time (ATAT)</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
