export type ProcessState = 'New' | 'Ready' | 'Running' | 'Blocked' | 'Terminated';

export type AlgorithmId = 'FCFS' | 'SJF' | 'RoundRobin' | 'Priority';

export type SchedulingMode = 'Preemptive' | 'NonPreemptive';

export interface ProcessDefinition {
  pid: string;           // e.g. "P1"
  arrivalTime: number;   // ≥ 0
  burstTime: number;     // ≥ 1
  priority?: number;     // ≥ 1; required for Priority algorithm
}

export interface ProcessSnapshot {
  pid: string;
  state: ProcessState;
  remainingBurst: number;
  arrivalTime: number;
  burstTime: number;
  priority?: number;
  firstCpuTime: number | null;   // null until first scheduled
  completionTime: number | null; // null until Terminated
  waitingTime: number | null;
  turnaroundTime: number | null;
  responseTime: number | null;
}

export interface GanttSegment {
  pid: string | 'Idle';
  startTime: number;
  endTime: number;
  color: string;
}

export interface EventLogEntry {
  time: number;
  message: string;
}

export interface SimulationTick {
  clock: number;
  processes: ProcessSnapshot[];
  readyQueue: string[];            // ordered PIDs
  runningPid: string | null;
  ganttSegments: GanttSegment[];
  eventLog: EventLogEntry[];
  isComplete: boolean;
}

export interface AggregateMetrics {
  totalWaitingTime: number;
  avgWaitingTime: number;
  totalTurnaroundTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  cpuUtilization: number;   // 0–100
  throughput: number;       // processes / time unit
}

export interface AlgorithmConfig {
  algorithmId: AlgorithmId;
  mode: SchedulingMode;
  timeQuantum?: number;     // required for RoundRobin
}

export interface SchedulerEngine {
  /** Initialize or re-initialize the engine with a process set and algorithm. */
  init(processes: ProcessDefinition[], config: AlgorithmConfig): void;
  /** Advance simulation by one tick. Returns the new state snapshot. */
  tick(): SimulationTick;
  /** Returns whether the simulation has finished. */
  isComplete(): boolean;
  /** Compute aggregate metrics (only valid when isComplete() === true). */
  computeMetrics(): AggregateMetrics;
}

export interface ValidationResult {
  valid: boolean;
  fieldErrors: Record<string, string>;  // field id → error message
  globalErrors: string[];
}
