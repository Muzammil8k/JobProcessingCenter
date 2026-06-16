import { create } from 'zustand';
import type {
  ProcessDefinition,
  AlgorithmConfig,
  SimulationTick,
  AggregateMetrics,
  AlgorithmId,
} from '../engine/types';
import { validateProcessDefinitions } from '../engine/validation';
import { SchedulerEngineImpl } from '../engine/schedulerEngine';
import { runComparison } from '../engine/comparisonRunner';

export interface SimulationStore {
  // Input Definitions
  processDefinitions: ProcessDefinition[];
  algorithmConfig: AlgorithmConfig;

  // Runtime State
  status: 'idle' | 'running' | 'paused' | 'complete';
  currentTick: SimulationTick | null;
  history: SimulationTick[];
  speed: number; // Multiplier (0.5 to 4.0)
  error: string | null;
  fieldErrors: Record<string, string>;
  globalErrors: string[];

  // Comparison State
  comparisonMode: boolean;
  comparisonResults: Record<AlgorithmId, AggregateMetrics> | null;

  // Actions
  addProcess(def?: Partial<Omit<ProcessDefinition, 'pid'>>): void;
  removeProcess(pid: string): void;
  updateProcess(pid: string, updates: Partial<ProcessDefinition>): void;
  loadExample(): void;
  setAlgorithmConfig(config: AlgorithmConfig): void;

  startSimulation(): void;
  pauseSimulation(): void;
  resumeSimulation(): void;
  stepSimulation(): void;
  stepBackward(): void;
  resetSimulation(): void;
  setSpeed(multiplier: number): void;

  toggleComparisonMode(): void;
  clearEventLog(): void;
  exportEventLog(): void;
  dismissError(): void;
}

// Stateful engine instance preserved outside the reactive state to avoid rendering loops
let engineInstance: SchedulerEngineImpl | null = null;

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  processDefinitions: [],
  algorithmConfig: { algorithmId: 'FCFS', mode: 'NonPreemptive' },

  status: 'idle',
  currentTick: null,
  history: [],
  speed: 1.0,
  error: null,
  fieldErrors: {},
  globalErrors: [],

  comparisonMode: false,
  comparisonResults: null,

  addProcess: (def) => {
    const defs = get().processDefinitions;
    if (defs.length >= 20) return;

    const existingNums = new Set(defs.map((p) => parseInt(p.pid.replace('P', ''), 10)));
    let nextNum = 1;
    while (existingNums.has(nextNum) && nextNum <= 20) {
      nextNum++;
    }
    const pid = `P${nextNum}`;
    const newProcess: ProcessDefinition = {
      pid,
      arrivalTime: def?.arrivalTime ?? 0,
      burstTime: def?.burstTime ?? 1,
      priority: def?.priority ?? 1,
    };

    set({
      processDefinitions: [...defs, newProcess],
    });
  },

  removeProcess: (pid) => {
    set({
      processDefinitions: get().processDefinitions.filter((p) => p.pid !== pid),
    });
  },

  updateProcess: (pid, updates) => {
    set({
      processDefinitions: get().processDefinitions.map((p) =>
        p.pid === pid ? { ...p, ...updates } : p
      ),
    });
  },

  loadExample: () => {
    set({
      processDefinitions: [
        { pid: 'P1', arrivalTime: 0, burstTime: 3, priority: 2 },
        { pid: 'P2', arrivalTime: 1, burstTime: 2, priority: 1 },
        { pid: 'P3', arrivalTime: 4, burstTime: 1, priority: 3 },
      ],
    });
  },

  setAlgorithmConfig: (config) => {
    engineInstance = null;
    set({
      algorithmConfig: config,
      status: 'idle',
      currentTick: null,
      history: [],
      error: null,
      fieldErrors: {},
      globalErrors: [],
    });
  },

  startSimulation: () => {
    if (get().status === 'running') return;

    const processes = get().processDefinitions;
    const config = get().algorithmConfig;

    const validation = validateProcessDefinitions(processes, config);
    if (!validation.valid) {
      set({
        fieldErrors: validation.fieldErrors,
        globalErrors: validation.globalErrors,
      });
      return;
    }

    engineInstance = new SchedulerEngineImpl();
    engineInstance.init(processes, config);

    // Grab initial tick (at clock=0)
    const initialTick = (engineInstance as any).getSnapshot();

    set({
      status: 'running',
      currentTick: initialTick,
      history: [initialTick],
      error: null,
      fieldErrors: {},
      globalErrors: [],
    });
  },

  pauseSimulation: () => {
    if (get().status !== 'running') return;
    set({ status: 'paused' });
  },

  resumeSimulation: () => {
    if (get().status !== 'paused') return;

    // Verify engine instance is intact
    if (!engineInstance || !get().currentTick) {
      set({ error: 'Cannot resume: Simulation state is corrupted.' });
      return;
    }

    set({ status: 'running', error: null });
  },

  stepSimulation: () => {
    if (get().status !== 'running' && get().status !== 'paused') {
      set({ error: 'Simulation is not active or is already complete.' });
      return;
    }

    if (!engineInstance) {
      set({ error: 'Simulation engine is not initialized.' });
      return;
    }

    const nextTick = engineInstance.tick();
    const isComplete = engineInstance.isComplete();

    set({
      currentTick: nextTick,
      history: [...get().history, nextTick],
      status: isComplete ? 'complete' : get().status,
      error: null,
    });
  },

  stepBackward: () => {
    if (get().status !== 'paused' && get().status !== 'complete') {
      set({ error: 'Simulation is not paused.' });
      return;
    }

    const currentHistory = get().history;
    if (currentHistory.length <= 1) {
      set({ error: 'Cannot step backward: Already at the beginning.' });
      return;
    }

    const nextHistory = currentHistory.slice(0, -1);
    const prevTick = nextHistory[nextHistory.length - 1];

    // Re-initialize the scheduler engine and fast forward it to sync state
    engineInstance = new SchedulerEngineImpl();
    engineInstance.init(get().processDefinitions, get().algorithmConfig);
    for (let i = 0; i < prevTick.clock; i++) {
      engineInstance.tick();
    }

    set({
      currentTick: prevTick,
      history: nextHistory,
      status: 'paused', // Stepping back forces status to paused
      error: null,
    });
  },

  resetSimulation: () => {
    engineInstance = null;
    set({
      status: 'idle',
      currentTick: null,
      history: [],
      error: null,
      fieldErrors: {},
      globalErrors: [],
    });
  },

  setSpeed: (multiplier) => {
    set({ speed: multiplier });
  },

  toggleComparisonMode: () => {
    const active = !get().comparisonMode;
    let results = null;

    if (active && get().processDefinitions.length > 0) {
      try {
        results = runComparison(
          get().processDefinitions,
          get().algorithmConfig.timeQuantum ?? 2
        );
      } catch (e) {
        // Fallback if comparison run fails
      }
    }

    set({
      comparisonMode: active,
      comparisonResults: results,
    });
  },

  clearEventLog: () => {
    const tick = get().currentTick;
    if (tick) {
      set({
        currentTick: {
          ...tick,
          eventLog: [],
        },
      });
    }
  },

  exportEventLog: () => {
    const tick = get().currentTick;
    if (!tick || tick.eventLog.length === 0) return;

    const logText = tick.eventLog.map((e) => e.message).join('\n');
    const blob = new Blob([logText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.download = `event-log-${timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  dismissError: () => {
    set({ error: null });
  },
}));
