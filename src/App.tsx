import { useEffect } from 'react';
import { useSimulationStore } from './store/simulationStore';
import { useSimulationClock } from './hooks/useSimulationClock';
import { Header } from './components/Header';
import { AlgorithmSelector } from './components/AlgorithmSelector';
import { ProcessTable } from './components/ProcessTable';
import { SimulationControlBar } from './components/SimulationControlBar';
import { ReadyQueuePanel } from './components/ReadyQueuePanel';
import { ProcessStateDiagram } from './components/ProcessStateDiagram';
import { GanttChartPanel } from './components/GanttChartPanel';
import { EventLogPanel } from './components/EventLogPanel';
import { MetricsPanel } from './components/MetricsPanel';
import { ComparisonPanel } from './components/ComparisonPanel';
import './App.css';

function App() {
  const { status, speed, comparisonMode, stepSimulation } = useSimulationStore();

  // Instantiate custom simulation clock hook
  const { start, pause, stop } = useSimulationClock(speed, () => {
    stepSimulation();
  });

  // Sync react clock hook state with zustand store status
  useEffect(() => {
    if (status === 'running') {
      start();
    } else if (status === 'paused') {
      pause();
    } else {
      stop();
    }
  }, [status, start, pause, stop]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200">
      <Header />

      <main className="flex-grow max-w-[1400px] w-full mx-auto px-4 md:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Setup & Configuration Inputs (lg: 5 columns) */}
        <div className="lg:col-span-5 space-y-6 flex flex-col w-full">
          {/* Scheduler Selection & Parameters Card */}
          <div className="bg-slate-800/40 backdrop-blur-md border border-slate-700/60 rounded-xl p-5 shadow-xl transition-all duration-300">
            <h2 className="text-lg font-semibold text-slate-100 mb-3.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              Scheduler Algorithm Configuration
            </h2>
            <AlgorithmSelector />
          </div>

          {/* Core Execution Controls Bar */}
          <SimulationControlBar />

          {/* Process Definition & Interactive Fields Table */}
          <ProcessTable />
        </div>

        {/* Right Side: Execution Outputs & Visual Diagrams (lg: 7 columns) */}
        <div className="lg:col-span-7 space-y-6 flex flex-col w-full">
          {!comparisonMode && (
            <>
              {/* Ready Queue Cards & Executing Thread */}
              <ReadyQueuePanel />

              {/* State Machine Transition Diagram */}
              <ProcessStateDiagram />

              {/* Vector SVG Gantt Timeline */}
              <GanttChartPanel />

              {/* Completed Aggregate Statistics Dashboard */}
              <MetricsPanel />

              {/* Terminal-style Chronological Event Log */}
              <EventLogPanel />
            </>
          )}

          {/* Comparison Panel: acts as toggle card when inactive, full dashboard when active */}
          <ComparisonPanel />
        </div>
      </main>
    </div>
  );
}

export default App;
