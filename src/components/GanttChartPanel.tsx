import React from 'react';
import { useSimulationStore } from '../store/simulationStore';

export const GanttChartPanel: React.FC = () => {
  const { currentTick, status } = useSimulationStore();

  const isActive = status !== 'idle';
  const clock = currentTick?.clock ?? 0;
  const segments = currentTick?.ganttSegments ?? [];

  if (!isActive || clock === 0) {
    return (
      <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
        <h2 className="text-xl font-semibold text-slate-100 mb-4 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          Gantt Chart Timeline
        </h2>
        <div className="text-center py-8 border border-dashed border-slate-700 rounded-lg text-slate-400 text-sm italic">
          No execution timeline available yet. Start the simulation to see the Gantt chart.
        </div>
      </div>
    );
  }

  const isLongSim = clock > 60;
  const tickWidth = 24; // 24px per tick unit
  const virtualWidth = clock * tickWidth;
  const svgHeight = 90;

  // Render the SVG chart
  const renderSvg = () => (
    <svg
      width={isLongSim ? virtualWidth : '100%'}
      height={svgHeight}
      viewBox={isLongSim ? undefined : `0 0 ${virtualWidth} ${svgHeight}`}
      className="overflow-visible select-none"
    >
      {/* Background segments */}
      {segments.map((seg, idx) => {
        const x = seg.startTime * tickWidth;
        const w = (seg.endTime - seg.startTime) * tickWidth;
        const textX = x + w / 2;
        
        // Use standard rounded rect properties or standard path
        return (
          <g key={`${seg.pid}-${seg.startTime}-${idx}`}>
            <rect
              x={x}
              y={5}
              width={w}
              height={40}
              fill={seg.color}
              rx={4}
              ry={4}
              className="stroke-slate-900/40 stroke-2 transition-all duration-300"
            />
            {w >= 18 && (
              <text
                x={textX}
                y={28}
                textAnchor="middle"
                fill="#FFFFFF"
                className="text-[11px] font-bold tracking-wider pointer-events-none drop-shadow"
              >
                {seg.pid}
              </text>
            )}
          </g>
        );
      })}

      {/* Axis line */}
      <line
        x1={0}
        y1={52}
        x2={virtualWidth}
        y2={52}
        stroke="#475569"
        strokeWidth={1.5}
      />

      {/* Ticks and markers */}
      {Array.from({ length: clock + 1 }).map((_, t) => {
        const x = t * tickWidth;
        return (
          <g key={`tick-${t}`}>
            <line
              x1={x}
              y1={52}
              x2={x}
              y2={57}
              stroke="#475569"
              strokeWidth={1.5}
            />
            <text
              x={x}
              y={72}
              textAnchor="middle"
              fill="#94A3B8"
              className="text-[9px] font-medium font-mono"
            >
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );

  return (
    <div className="w-full bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-6 shadow-xl transition-all duration-300">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          Gantt Chart Timeline
        </h2>
        <span className="text-xs text-slate-400 font-medium">
          Total Time: <span className="text-slate-200 font-bold">{clock} units</span>
        </span>
      </div>

      <div
        className={`w-full ${
          isLongSim
            ? 'overflow-x-auto scrollbar-thin scrollbar-thumb-slate-700/60 scrollbar-track-slate-900/20 pb-4'
            : ''
        }`}
      >
        <div className="min-w-full inline-block align-middle py-1">
          {renderSvg()}
        </div>
      </div>
    </div>
  );
};
