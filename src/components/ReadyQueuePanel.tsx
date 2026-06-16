import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { assignColors } from '../engine/colors';

export const ReadyQueuePanel: React.FC = () => {
  const { currentTick, processDefinitions, status } = useSimulationStore();

  const isActive = status !== 'idle';
  const pids = processDefinitions.map((p) => p.pid);
  const colorMap = assignColors(pids);

  const readyQueue = currentTick?.readyQueue || [];
  const runningPid = currentTick?.runningPid || null;
  const processes = currentTick?.processes || [];

  // Find snapshots
  const runningSnapshot = runningPid
    ? processes.find((p) => p.pid === runningPid) || null
    : null;

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
      <h2 className="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
        CPU & Queue Status
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CPU/Running Block */}
        <div className="md:col-span-1 bg-slate-900/40 rounded-xl p-4 border border-slate-700/40 flex flex-col justify-between h-40 transition-all duration-300">
          <div className="flex justify-between items-center border-b border-slate-700/50 pb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              CPU state
            </span>
            {isActive && runningSnapshot ? (
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            ) : null}
          </div>

          {!isActive ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm italic py-4">
              Simulation Not Started
            </div>
          ) : runningSnapshot ? (
            <div
              className="flex-1 flex flex-col justify-center py-2 transition-all duration-300"
              style={{ borderLeft: `4px solid ${colorMap[runningSnapshot.pid] || '#fff'}` }}
            >
              <div className="pl-3">
                <div className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  {runningSnapshot.pid}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Running
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Remaining Burst:{' '}
                  <span className="font-semibold text-slate-200">
                    {runningSnapshot.remainingBurst}s
                  </span>{' '}
                  / {runningSnapshot.burstTime}s
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-amber-400/80 text-sm font-medium italic py-4 bg-amber-500/5 rounded-lg border border-dashed border-amber-500/20">
              <span>CPU Idle</span>
            </div>
          )}
        </div>

        {/* Ready Queue Block */}
        <div className="md:col-span-2 bg-slate-900/40 rounded-xl p-4 border border-slate-700/40 flex flex-col justify-between min-h-40 transition-all duration-300">
          <div className="flex justify-between items-center border-b border-slate-700/50 pb-2 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ready Queue ({readyQueue.length})
            </span>
          </div>

          {!isActive || readyQueue.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm italic py-6">
              Queue is empty
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto pb-2 flex gap-3 items-center">
              {readyQueue.map((pid, idx) => {
                const snap = processes.find((p) => p.pid === pid);
                if (!snap) return null;
                const borderClr = colorMap[pid] || '#fff';

                return (
                  <div
                    key={pid}
                    className="flex-shrink-0 w-28 bg-slate-800/80 rounded-lg p-2.5 border-l-4 border border-slate-700/50 relative hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                    style={{ borderLeftColor: borderClr }}
                  >
                    <div className="text-xs font-bold text-slate-400 absolute top-1 right-2">
                      #{idx + 1}
                    </div>
                    <div className="font-semibold text-slate-100 text-sm">{pid}</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Rem Burst:{' '}
                      <span className="font-semibold text-slate-200">
                        {snap.remainingBurst}
                      </span>
                    </div>
                    <div className="text-[10px] inline-block mt-1 px-1.5 py-0.2 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">
                      {snap.state}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
