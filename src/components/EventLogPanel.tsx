import React, { useEffect, useRef } from 'react';
import { useSimulationStore } from '../store/simulationStore';

export const EventLogPanel: React.FC = () => {
  const { currentTick, clearEventLog, exportEventLog, status } = useSimulationStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const isActive = status !== 'idle';
  const eventLog = currentTick?.eventLog || [];
  const isEmpty = eventLog.length === 0;

  // Auto-scroll the internal container to the bottom on new events
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [eventLog.length]);

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl flex flex-col h-[320px] transition-all duration-300">
      <div className="flex justify-between items-center mb-4 border-b border-slate-700/50 pb-2">
        <h2 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 animate-pulse" />
          Event Log
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => clearEventLog()}
            disabled={!isActive || isEmpty}
            type="button"
            className="px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200 bg-slate-850 hover:bg-slate-750 active:bg-slate-700 border border-slate-700 rounded-lg disabled:opacity-30 disabled:hover:text-slate-400 disabled:cursor-not-allowed transition-all duration-200"
          >
            Clear Log
          </button>
          <button
            onClick={() => exportEventLog()}
            disabled={!isActive || isEmpty}
            type="button"
            className="px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 active:bg-indigo-500/30 border border-indigo-500/30 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200"
          >
            Export Log
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 bg-slate-950/60 border border-slate-900 rounded-lg p-4 font-mono text-xs text-slate-300 overflow-y-auto space-y-2 select-text scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent"
      >
        {!isActive ? (
          <div className="text-slate-500 italic text-center py-12">
            Waiting for simulation to start...
          </div>
        ) : isEmpty ? (
          <div className="text-slate-500 italic text-center py-12">
            No events logged.
          </div>
        ) : (
          eventLog.map((entry, index) => (
            <div
              key={`${entry.time}-${index}`}
              className="border-l-2 border-slate-750 pl-2 py-0.5 hover:bg-slate-900/40 transition-colors duration-150"
            >
              <span className="text-indigo-400 font-bold mr-2">
                [T={entry.time}]
              </span>
              <span className="text-slate-300">{entry.message.replace(/\[T=\d+\]\s*/, '')}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
