import React, { useState } from 'react';
import { createPortal } from 'react-dom';

export const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="w-full bg-slate-900/60 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex justify-between items-center z-30 sticky top-0 shadow-lg">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-indigo-650 flex items-center justify-center shadow-md shadow-indigo-550/20 border border-indigo-550/30">
          <svg
            className="w-5 h-5 text-indigo-100"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.656 48.656 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3M3 12a9 9 0 019-9m9 9a9 9 0 01-9 9m0 0c-2.28 0-4.43-.88-6.06-2.44M12 12v.01"
            />
          </svg>
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-100 leading-tight">Job Processing Center</h1>
          <p className="text-xs text-slate-400 font-medium">OS CPU Scheduling Simulator</p>
        </div>
      </div>

      <button
        onClick={() => setIsOpen(true)}
        type="button"
        className="px-3.5 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-lg active:scale-95 transition-all duration-200"
      >
        Documentation
      </button>

      {/* Render modal directly in document.body using Portal */}
      {isOpen &&
        createPortal(
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 overflow-y-auto flex justify-center p-4 py-8 transition-all duration-300">
            <div
              className="bg-slate-900 border border-slate-700/60 w-full max-w-2xl rounded-2xl p-6 shadow-2xl relative flex flex-col my-auto max-h-[80vh] animate-in fade-in zoom-in-95 duration-200"
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
            >
              <button
                onClick={() => setIsOpen(false)}
                type="button"
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 text-lg font-bold w-8 h-8 flex items-center justify-center rounded-full bg-slate-800/50 hover:bg-slate-800 transition-all duration-150"
                aria-label="Close Documentation"
              >
                ✕
              </button>

              <h2 id="modal-title" className="text-xl font-bold text-slate-100 mb-4 border-b border-slate-800 pb-2">
                CPU Scheduling Concepts
              </h2>

              <div className="flex-1 overflow-y-auto space-y-5 pr-2 text-sm text-slate-300 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                <div>
                  <h3 className="font-semibold text-indigo-400 mb-1">Supported Algorithms</h3>
                  <ul className="list-disc pl-5 space-y-2 text-slate-300">
                    <li>
                      <strong className="text-slate-200">First-Come, First-Served (FCFS):</strong> Processes are scheduled in the order of their arrival. It is non-preemptive.
                    </li>
                    <li>
                      <strong className="text-slate-200">Shortest Job First (SJF):</strong> Schedules the process with the shortest remaining burst time. Available in Preemptive (SRTF) and Non-Preemptive modes.
                    </li>
                    <li>
                      <strong className="text-slate-200">Round Robin (RR):</strong> Each process is assigned a cyclic execution time slice (quantum). Preemptive only.
                    </li>
                    <li>
                      <strong className="text-slate-200">Priority Scheduling:</strong> Schedules the process with the highest priority (lowest numeric value). Available in Preemptive and Non-Preemptive modes.
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-emerald-400 mb-1">Performance Metrics</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong className="text-slate-200">Waiting Time (WT):</strong> Total time a process spends waiting in the Ready Queue. <code className="text-[11px] bg-slate-950 px-1 py-0.5 rounded font-mono">WT = Completion Time - Arrival Time - Burst Time</code>.
                    </li>
                    <li>
                      <strong className="text-slate-200">Turnaround Time (TAT):</strong> Time from process arrival to execution completion. <code className="text-[11px] bg-slate-950 px-1 py-0.5 rounded font-mono">TAT = Completion Time - Arrival Time</code>.
                    </li>
                    <li>
                      <strong className="text-slate-200">Response Time (RT):</strong> Time from process arrival until first scheduled on CPU. <code className="text-[11px] bg-slate-950 px-1 py-0.5 rounded font-mono">RT = First CPU Time - Arrival Time</code>.
                    </li>
                    <li>
                      <strong className="text-slate-200">CPU Utilization:</strong> Percentage of simulation ticks where the CPU was executing a process.
                    </li>
                    <li>
                      <strong className="text-slate-200">Throughput:</strong> Total completed processes per simulation unit of time.
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-3 flex justify-end">
                <button
                  onClick={() => setIsOpen(false)}
                  type="button"
                  className="px-4 py-2 text-sm font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 active:bg-slate-750 border border-slate-700 rounded-lg transition-all duration-150"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
