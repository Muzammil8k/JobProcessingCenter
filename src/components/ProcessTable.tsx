import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { assignColors } from '../engine/colors';
import type { ProcessState } from '../engine/types';

export const ProcessTable: React.FC = () => {
  const {
    processDefinitions,
    algorithmConfig,
    status,
    currentTick,
    fieldErrors,
    addProcess,
    removeProcess,
    updateProcess,
    loadExample,
  } = useSimulationStore();

  const isIdle = status === 'idle';
  const showPriority = algorithmConfig.algorithmId === 'Priority';

  // Get active processes list (current tick snapshots if running, else static inputs)
  const isActive = status !== 'idle';
  const processes = isActive && currentTick ? currentTick.processes : [];
  const displayList = isActive ? processes : processDefinitions;

  // Assign colors
  const pids = processDefinitions.map((p) => p.pid);
  const colorMap = assignColors(pids);

  // Compute highest / lowest waiting time for highlights when complete
  const showHighlights = status === 'complete';
  let minWT = Infinity;
  let maxWT = -Infinity;
  if (showHighlights && processes.length > 0) {
    processes.forEach((p) => {
      const wt = p.waitingTime ?? 0;
      if (wt < minWT) minWT = wt;
      if (wt > maxWT) maxWT = wt;
    });
  }

  const handleNumberChange = (
    pid: string,
    field: 'arrivalTime' | 'burstTime' | 'priority',
    value: string
  ) => {
    const parsed = value === '' ? ('' as any) : Number(value);
    updateProcess(pid, { [field]: parsed });
  };

  const getStateBadgeClass = (state: ProcessState) => {
    switch (state) {
      case 'New':
        return 'bg-slate-500/10 text-slate-400 border-slate-700/50';
      case 'Ready':
        return 'bg-blue-500/10 text-blue-400 border-blue-700/50';
      case 'Running':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-700/50';
      case 'Blocked':
        return 'bg-orange-500/10 text-orange-400 border-orange-700/50';
      case 'Terminated':
        return 'bg-rose-500/10 text-rose-400 border-rose-700/50';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-700/50';
    }
  };

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 mb-1">Process Configuration</h2>
          <p className="text-sm text-slate-400">
            Define arrival times, burst times, and priorities (1 to 20 processes).
          </p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <button
            onClick={() => loadExample()}
            disabled={!isIdle}
            type="button"
            className="flex-1 sm:flex-initial px-4 py-2 text-sm font-medium text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 active:bg-indigo-500/30 border border-indigo-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Load Example
          </button>
          <button
            onClick={() => addProcess()}
            disabled={!isIdle || processDefinitions.length >= 20}
            type="button"
            className="flex-1 sm:flex-initial px-4 py-2 text-sm font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 active:bg-emerald-500/30 border border-emerald-500/30 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          >
            Add Process
          </button>
        </div>
      </div>

      {displayList.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-700 rounded-lg">
          <p className="text-slate-400 mb-2">No processes defined.</p>
          <p className="text-xs text-slate-500">
            Click "Add Process" or "Load Example" to get started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-700">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-800/80 text-slate-300 text-xs font-semibold uppercase tracking-wider border-b border-slate-700">
                <th className="px-4 py-3">PID</th>
                <th className="px-4 py-3 w-32">Arrival Time</th>
                <th className="px-4 py-3 w-32">Burst Time</th>
                {showPriority && <th className="px-4 py-3 w-32">Priority</th>}
                {isActive && (
                  <>
                    <th className="px-4 py-3">State</th>
                    <th className="px-4 py-3">Rem Burst</th>
                    <th className="px-4 py-3">WT</th>
                    <th className="px-4 py-3">TAT</th>
                    <th className="px-4 py-3">RT</th>
                  </>
                )}
                {!isActive && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 bg-slate-900/20">
              {displayList.map((proc) => {
                const atError = fieldErrors[`${proc.pid}.arrivalTime`];
                const btError = fieldErrors[`${proc.pid}.burstTime`];
                const prioError = fieldErrors[`${proc.pid}.priority`];

                // Runtime snapshots helper
                const snap = isActive ? (proc as any) : null;
                const isMinWT = showHighlights && minWT !== maxWT && snap && snap.waitingTime === minWT;
                const isMaxWT = showHighlights && minWT !== maxWT && snap && snap.waitingTime === maxWT;

                let rowHighlightClass = '';
                if (isMinWT) rowHighlightClass = 'bg-emerald-950/20 border-l-4 border-l-emerald-500';
                else if (isMaxWT) rowHighlightClass = 'bg-rose-950/20 border-l-4 border-l-rose-500';

                return (
                  <tr
                    key={proc.pid}
                    className={`hover:bg-slate-800/20 transition-all duration-150 ${rowHighlightClass}`}
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-slate-300">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: colorMap[proc.pid] }}
                          aria-hidden="true"
                        />
                        <span>{proc.pid}</span>
                        {isMinWT && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase font-bold tracking-wide">
                            Min WT
                          </span>
                        )}
                        {isMaxWT && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase font-bold tracking-wide">
                            Max WT
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {isIdle ? (
                        <div className="flex flex-col">
                          <input
                            type="number"
                            value={proc.arrivalTime}
                            onChange={(e) => handleNumberChange(proc.pid, 'arrivalTime', e.target.value)}
                            disabled={!isIdle}
                            aria-label={`${proc.pid} Arrival Time`}
                            className={`w-24 px-3 py-1.5 text-sm bg-slate-950/40 text-slate-100 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                              atError
                                ? 'border-red-500/70 focus:ring-red-500/50'
                                : 'border-slate-700 focus:ring-indigo-500/50 focus:border-indigo-500'
                            }`}
                          />
                          {atError && (
                            <span role="alert" className="text-xs text-red-400 mt-1 font-medium">
                              {atError}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm font-mono text-slate-300 pl-3">{proc.arrivalTime}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isIdle ? (
                        <div className="flex flex-col">
                          <input
                            type="number"
                            value={proc.burstTime}
                            onChange={(e) => handleNumberChange(proc.pid, 'burstTime', e.target.value)}
                            disabled={!isIdle}
                            aria-label={`${proc.pid} Burst Time`}
                            className={`w-24 px-3 py-1.5 text-sm bg-slate-950/40 text-slate-100 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                              btError
                                ? 'border-red-500/70 focus:ring-red-500/50'
                                : 'border-slate-700 focus:ring-indigo-500/50 focus:border-indigo-500'
                            }`}
                          />
                          {btError && (
                            <span role="alert" className="text-xs text-red-400 mt-1 font-medium">
                              {btError}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm font-mono text-slate-300 pl-3">{proc.burstTime}</span>
                      )}
                    </td>
                    {showPriority && (
                      <td className="px-4 py-3">
                        {isIdle ? (
                          <div className="flex flex-col">
                            <input
                              type="number"
                              value={proc.priority ?? ''}
                              onChange={(e) => handleNumberChange(proc.pid, 'priority', e.target.value)}
                              disabled={!isIdle}
                              aria-label={`${proc.pid} Priority`}
                              className={`w-24 px-3 py-1.5 text-sm bg-slate-950/40 text-slate-100 border rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                                prioError
                                  ? 'border-red-500/70 focus:ring-red-500/50'
                                  : 'border-slate-700 focus:ring-indigo-500/50 focus:border-indigo-500'
                              }`}
                            />
                            {prioError && (
                              <span role="alert" className="text-xs text-red-400 mt-1 font-medium">
                                {prioError}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm font-mono text-slate-300 pl-3">{proc.priority ?? '-'}</span>
                        )}
                      </td>
                    )}
                    {isActive && snap && (
                      <>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getStateBadgeClass(
                              snap.state
                            )}`}
                          >
                            {snap.state}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-300">
                          {snap.remainingBurst}s
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-300">
                          {snap.waitingTime !== null ? `${snap.waitingTime}s` : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-300">
                          {snap.turnaroundTime !== null ? `${snap.turnaroundTime}s` : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-slate-300">
                          {snap.responseTime !== null ? `${snap.responseTime}s` : '-'}
                        </td>
                      </>
                    )}
                    {!isActive && (
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => removeProcess(proc.pid)}
                          disabled={!isIdle}
                          type="button"
                          aria-label={`Remove Process ${proc.pid}`}
                          className="px-3 py-1.5 text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 active:bg-red-500/30 border border-red-500/20 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                        >
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
