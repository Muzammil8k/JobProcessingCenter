import type {
  ProcessDefinition,
  AlgorithmConfig,
  SimulationTick,
  AggregateMetrics,
  ProcessSnapshot,
  GanttSegment,
  EventLogEntry,
  SchedulerEngine,
} from './types';
import { assignColors, IDLE_COLOR } from './colors';
import { FCFSAlgorithm } from './algorithms/fcfs';
import { SJFAlgorithm } from './algorithms/sjf';
import { RoundRobinAlgorithm } from './algorithms/roundRobin';
import { PriorityAlgorithm } from './algorithms/priority';
import type { SchedulerAlgorithm } from './algorithms/base';
import {
  fmtArrival,
  fmtReadyQueue,
  fmtStarted,
  fmtResumed,
  fmtContextSwitch,
  fmtTerminated,
  fmtIdle,
} from './eventLog';
import { comparePid } from './utils';

export class SchedulerEngineImpl implements SchedulerEngine {
  private processes: ProcessSnapshot[] = [];
  private config!: AlgorithmConfig;
  private clock = 0;
  private algorithm!: SchedulerAlgorithm;
  private ganttSegments: GanttSegment[] = [];
  private eventLog: EventLogEntry[] = [];
  private runningPid: string | null = null;
  private colorMap: Record<string, string> = {};

  init(processes: ProcessDefinition[], config: AlgorithmConfig): void {
    this.clock = 0;
    this.config = config;
    this.ganttSegments = [];
    this.eventLog = [];
    this.runningPid = null;

    // Assign colors
    const pids = processes.map((p) => p.pid);
    this.colorMap = assignColors(pids);

    // Build initial snapshots
    this.processes = processes.map((p) => ({
      pid: p.pid,
      state: 'New',
      remainingBurst: p.burstTime,
      arrivalTime: p.arrivalTime,
      burstTime: p.burstTime,
      priority: p.priority,
      firstCpuTime: null,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    }));

    // Instantiate algorithm
    switch (config.algorithmId) {
      case 'FCFS':
        this.algorithm = new FCFSAlgorithm();
        break;
      case 'SJF':
        this.algorithm = new SJFAlgorithm(config.mode);
        break;
      case 'RoundRobin':
        this.algorithm = new RoundRobinAlgorithm(config.timeQuantum ?? 2);
        break;
      case 'Priority':
        this.algorithm = new PriorityAlgorithm(config.mode);
        break;
    }

    // Admit processes arriving at T=0
    this.admitArrivals(0);
  }

  private admitArrivals(time: number): void {
    const newArrivals = this.processes
      .filter((p) => p.state === 'New' && p.arrivalTime === time)
      .sort((a, b) => comparePid(a.pid, b.pid));

    newArrivals.forEach((p) => {
      p.state = 'Ready';
      this.logEvent(time, fmtArrival(time, p.pid));
      this.logEvent(time, fmtReadyQueue(time, p.pid));
    });
  }

  private logEvent(time: number, message: string): void {
    this.eventLog.push({ time, message });
  }

  tick(): SimulationTick {
    if (this.isComplete()) {
      return this.getSnapshot();
    }

    const startClock = this.clock;

    // 1. Get processes currently in Ready state and the Running process
    const readyQueueSnapshots = this.processes.filter((p) => p.state === 'Ready');
    const runningSnapshot = this.runningPid
      ? this.processes.find((p) => p.pid === this.runningPid) || null
      : null;

    // 2. Select the process to run for the interval [startClock, startClock + 1]
    const nextPid = this.algorithm.selectNext(
      readyQueueSnapshots,
      runningSnapshot,
      startClock
    );

    if (nextPid === null) {
      // CPU is Idle for this tick
      this.logEvent(startClock, fmtIdle(startClock));
      this.addGanttSegment('Idle', startClock, startClock + 1, IDLE_COLOR);
      this.runningPid = null;
    } else {
      const scheduled = this.processes.find((p) => p.pid === nextPid)!;

      // Handle context switch / started / resumed logging
      if (nextPid !== this.runningPid) {
        if (this.runningPid) {
          const prevRunning = this.processes.find((p) => p.pid === this.runningPid)!;
          if (prevRunning.state === 'Running') {
            prevRunning.state = 'Ready';
          }
          this.logEvent(
            startClock,
            fmtContextSwitch(startClock, this.runningPid, nextPid)
          );
        }

        if (scheduled.firstCpuTime === null) {
          scheduled.firstCpuTime = startClock;
          this.logEvent(startClock, fmtStarted(startClock, nextPid));
        } else {
          this.logEvent(startClock, fmtResumed(startClock, nextPid));
        }

        scheduled.state = 'Running';
        this.runningPid = nextPid;
      }

      // Execute: decrement remaining burst
      scheduled.remainingBurst--;
      this.addGanttSegment(nextPid, startClock, startClock + 1, this.colorMap[nextPid]);
    }

    // 3. Advance clock by 1
    this.clock++;

    // 4. Handle termination if a process was running and completed
    if (this.runningPid) {
      const runningProc = this.processes.find((p) => p.pid === this.runningPid)!;
      if (runningProc.remainingBurst === 0) {
        runningProc.state = 'Terminated';
        runningProc.completionTime = this.clock;

        // Compute metrics
        runningProc.turnaroundTime = runningProc.completionTime - runningProc.arrivalTime;
        runningProc.waitingTime = runningProc.turnaroundTime - runningProc.burstTime;
        runningProc.responseTime = runningProc.firstCpuTime! - runningProc.arrivalTime;

        this.logEvent(
          this.clock,
          fmtTerminated(
            this.clock,
            runningProc.pid,
            runningProc.turnaroundTime,
            runningProc.waitingTime
          )
        );

        this.runningPid = null;
      }
    }

    // 5. Admit any new arrivals at the new clock time
    this.admitArrivals(this.clock);

    return this.getSnapshot();
  }

  private addGanttSegment(
    pid: string | 'Idle',
    startTime: number,
    endTime: number,
    color: string
  ): void {
    if (this.ganttSegments.length > 0) {
      const last = this.ganttSegments[this.ganttSegments.length - 1];
      if (last.pid === pid) {
        last.endTime = endTime;
        return;
      }
    }
    this.ganttSegments.push({ pid, startTime, endTime, color });
  }

  isComplete(): boolean {
    return this.processes.every((p) => p.state === 'Terminated');
  }

  computeMetrics(): AggregateMetrics {
    if (!this.isComplete()) {
      throw new Error('Simulation is not complete. Cannot compute aggregate metrics.');
    }

    const n = this.processes.length;
    let totalWaitingTime = 0;
    let totalTurnaroundTime = 0;
    let totalResponseTime = 0;

    this.processes.forEach((p) => {
      totalWaitingTime += p.waitingTime ?? 0;
      totalTurnaroundTime += p.turnaroundTime ?? 0;
      totalResponseTime += p.responseTime ?? 0;
    });

    const totalTicks = this.clock;
    let busyTicks = 0;
    this.ganttSegments.forEach((seg) => {
      if (seg.pid !== 'Idle') {
        busyTicks += seg.endTime - seg.startTime;
      }
    });

    const cpuUtilization = totalTicks > 0 ? (busyTicks / totalTicks) * 100 : 0;
    const throughput = totalTicks > 0 ? n / totalTicks : 0;

    return {
      totalWaitingTime,
      avgWaitingTime: totalWaitingTime / n,
      totalTurnaroundTime,
      avgTurnaroundTime: totalTurnaroundTime / n,
      avgResponseTime: totalResponseTime / n,
      cpuUtilization,
      throughput,
    };
  }

  private getSnapshot(): SimulationTick {
    let readyQueue: string[] = [];
    const readyProcs = this.processes.filter((p) => p.state === 'Ready');

    if (this.config.algorithmId === 'RoundRobin') {
      const rrQueue = (this.algorithm as any).queue as string[] | undefined;
      const inRRQueue = rrQueue
        ? rrQueue.filter((pid) => {
            const p = this.processes.find((x) => x.pid === pid);
            return p ? p.state === 'Ready' : false;
          })
        : [];
      const newReady = readyProcs
        .filter((p) => !inRRQueue.includes(p.pid))
        .sort((a, b) => {
          if (a.arrivalTime !== b.arrivalTime) {
            return a.arrivalTime - b.arrivalTime;
          }
          return comparePid(a.pid, b.pid);
        })
        .map((p) => p.pid);
      readyQueue = [...inRRQueue, ...newReady];
    } else if (this.config.algorithmId === 'FCFS') {
      const sorted = [...readyProcs].sort((a, b) => {
        if (a.arrivalTime !== b.arrivalTime) {
          return a.arrivalTime - b.arrivalTime;
        }
        return comparePid(a.pid, b.pid);
      });
      readyQueue = sorted.map((p) => p.pid);
    } else if (this.config.algorithmId === 'SJF') {
      const sorted = [...readyProcs].sort((a, b) => {
        if (a.remainingBurst !== b.remainingBurst) {
          return a.remainingBurst - b.remainingBurst;
        }
        if (a.arrivalTime !== b.arrivalTime) {
          return a.arrivalTime - b.arrivalTime;
        }
        return comparePid(a.pid, b.pid);
      });
      readyQueue = sorted.map((p) => p.pid);
    } else if (this.config.algorithmId === 'Priority') {
      const sorted = [...readyProcs].sort((a, b) => {
        const prioA = a.priority ?? 1;
        const prioB = b.priority ?? 1;
        if (prioA !== prioB) {
          return prioA - prioB;
        }
        if (a.arrivalTime !== b.arrivalTime) {
          return a.arrivalTime - b.arrivalTime;
        }
        return comparePid(a.pid, b.pid);
      });
      readyQueue = sorted.map((p) => p.pid);
    }

    return {
      clock: this.clock,
      processes: this.processes.map((p) => ({ ...p })),
      readyQueue,
      runningPid: this.runningPid,
      ganttSegments: this.ganttSegments.map((s) => ({ ...s })),
      eventLog: this.eventLog.map((e) => ({ ...e })),
      isComplete: this.isComplete(),
    };
  }
}
