import React from 'react';
import { useSimulationStore } from '../store/simulationStore';
import type { AggregateMetrics } from '../engine/types';

export const MetricsPanel: React.FC = () => {
  const { currentTick, status } = useSimulationStore();

  if (status !== 'complete' || !currentTick) {
    return (
      <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
        <h2 className="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
          Aggregate Performance Metrics
        </h2>
        <div className="text-center py-8 border border-dashed border-slate-700 rounded-lg text-slate-500 text-sm italic">
          Metrics will be displayed here once the simulation runs to completion.
        </div>
      </div>
    );
  }

  const { processes, clock, ganttSegments } = currentTick;
  const n = processes.length;

  if (n === 0) return null;

  // Compute metrics in panel (robust backup)
  let totalWaitingTime = 0;
  let totalTurnaroundTime = 0;
  let totalResponseTime = 0;

  processes.forEach((p) => {
    totalWaitingTime += p.waitingTime ?? 0;
    totalTurnaroundTime += p.turnaroundTime ?? 0;
    totalResponseTime += p.responseTime ?? 0;
  });

  const totalTicks = clock;
  let busyTicks = 0;
  ganttSegments.forEach((seg) => {
    if (seg.pid !== 'Idle') {
      busyTicks += seg.endTime - seg.startTime;
    }
  });

  const cpuUtilization = totalTicks > 0 ? (busyTicks / totalTicks) * 100 : 0;
  const throughput = totalTicks > 0 ? n / totalTicks : 0;

  const metrics: AggregateMetrics & {
    avgWaitingTime: number;
    avgTurnaroundTime: number;
    avgResponseTime: number;
  } = {
    totalWaitingTime,
    avgWaitingTime: totalWaitingTime / n,
    totalTurnaroundTime,
    avgTurnaroundTime: totalTurnaroundTime / n,
    avgResponseTime: totalResponseTime / n,
    cpuUtilization,
    throughput,
  };

  const metricCards = [
    {
      label: 'Avg Waiting Time',
      value: `${metrics.avgWaitingTime.toFixed(2)}s`,
      desc: `Total: ${metrics.totalWaitingTime}s`,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
    },
    {
      label: 'Avg Turnaround Time',
      value: `${metrics.avgTurnaroundTime.toFixed(2)}s`,
      desc: `Total: ${metrics.totalTurnaroundTime}s`,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Avg Response Time',
      value: `${metrics.avgResponseTime.toFixed(2)}s`,
      desc: 'First CPU contact',
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
    },
    {
      label: 'CPU Utilization',
      value: `${metrics.cpuUtilization.toFixed(1)}%`,
      desc: `${busyTicks}s busy / ${totalTicks}s total`,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
    },
    {
      label: 'System Throughput',
      value: `${metrics.throughput.toFixed(3)} p/s`,
      desc: `${n} processes total`,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
    },
  ];

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
      <h2 className="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
        Simulation Performance Summary
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {metricCards.map((card, idx) => (
          <div
            key={idx}
            className={`${card.bgColor} border border-slate-700/40 rounded-xl p-4 flex flex-col justify-between hover:scale-[1.02] active:scale-[0.98] transition-all duration-200`}
          >
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                {card.label}
              </span>
              <span className={`text-2xl font-bold ${card.color} block`}>
                {card.value}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-medium">
              {card.desc}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
