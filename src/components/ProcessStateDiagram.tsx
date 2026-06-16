import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { assignColors } from '../engine/colors';
import type { ProcessState } from '../engine/types';

export const ProcessStateDiagram: React.FC = () => {
  const { currentTick, processDefinitions, status } = useSimulationStore();

  const isActive = status !== 'idle';
  const pids = processDefinitions.map((p) => p.pid);
  const colorMap = assignColors(pids);

  // Group processes by state
  const stateGroups: Record<ProcessState, { pid: string }[]> = {
    New: [],
    Ready: [],
    Running: [],
    Blocked: [],
    Terminated: [],
  };

  if (!isActive) {
    // If not active, all process definitions are in the "New" state
    processDefinitions.forEach((p) => {
      stateGroups.New.push({ pid: p.pid });
    });
  } else if (currentTick) {
    currentTick.processes.forEach((p) => {
      const state = p.state;
      if (stateGroups[state]) {
        stateGroups[state].push({ pid: p.pid });
      }
    });
  }

  const stateConfigs: {
    state: ProcessState;
    title: string;
    borderClass: string;
    bgClass: string;
    textClass: string;
    glowClass: string;
  }[] = [
    {
      state: 'New',
      title: 'New',
      borderClass: 'border-slate-700/60',
      bgClass: 'bg-slate-800/20',
      textClass: 'text-slate-400',
      glowClass: 'group-hover:shadow-slate-500/10',
    },
    {
      state: 'Ready',
      title: 'Ready',
      borderClass: 'border-blue-700/50',
      bgClass: 'bg-blue-950/20',
      textClass: 'text-blue-400',
      glowClass: 'group-hover:shadow-blue-500/10',
    },
    {
      state: 'Running',
      title: 'Running',
      borderClass: 'border-emerald-700/50',
      bgClass: 'bg-emerald-950/20',
      textClass: 'text-emerald-400',
      glowClass: 'group-hover:shadow-emerald-500/10',
    },
    {
      state: 'Blocked',
      title: 'Blocked',
      borderClass: 'border-orange-700/50',
      bgClass: 'bg-orange-950/20',
      textClass: 'text-orange-400',
      glowClass: 'group-hover:shadow-orange-500/10',
    },
    {
      state: 'Terminated',
      title: 'Terminated',
      borderClass: 'border-rose-700/50',
      bgClass: 'bg-rose-950/20',
      textClass: 'text-rose-400',
      glowClass: 'group-hover:shadow-rose-500/10',
    },
  ];

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
      <h2 className="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
        Process Lifecycle States
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {stateConfigs.map(({ state, title, borderClass, bgClass, textClass, glowClass }) => {
          const list = stateGroups[state] || [];
          return (
            <div
              key={state}
              className={`group flex flex-col h-40 rounded-xl border ${borderClass} ${bgClass} p-3 shadow-md transition-all duration-300 hover:scale-[1.01] hover:shadow-lg ${glowClass}`}
            >
              <div className="flex justify-between items-center mb-2 pb-1 border-b border-slate-700/40">
                <span className={`text-xs font-bold uppercase tracking-wider ${textClass}`}>
                  {title}
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded-full font-semibold">
                  {list.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin scrollbar-thumb-slate-700/40 scrollbar-track-transparent">
                {list.length === 0 ? (
                  <div className="text-[11px] text-slate-600 italic text-center mt-6">
                    Empty
                  </div>
                ) : (
                  list.map((proc) => {
                    const procColor = colorMap[proc.pid] || '#fff';
                    return (
                      <div
                        key={proc.pid}
                        className="flex items-center gap-2 bg-slate-900/50 hover:bg-slate-900 border border-slate-700/30 rounded-lg p-1.5 pl-2.5 transition-all duration-150"
                      >
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: procColor }}
                        />
                        <span className="text-xs font-bold text-slate-200">{proc.pid}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
