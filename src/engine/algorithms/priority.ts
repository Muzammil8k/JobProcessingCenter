import type { ProcessSnapshot } from '../types';
import type { SchedulerAlgorithm } from './base';
import { comparePid } from '../utils';

export class PriorityAlgorithm implements SchedulerAlgorithm {
  private mode: 'Preemptive' | 'NonPreemptive';

  constructor(mode: 'Preemptive' | 'NonPreemptive') {
    this.mode = mode;
  }

  selectNext(
    readyQueue: ProcessSnapshot[],
    running: ProcessSnapshot | null,
    _clock: number
  ): string | null {
    // 1. Non-Preemptive mode
    if (this.mode === 'NonPreemptive') {
      if (running && running.state === 'Running') {
        return running.pid;
      }
      if (readyQueue.length === 0) {
        return null;
      }
      const sorted = [...readyQueue].sort((a, b) => {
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
      return sorted[0].pid;
    }

    // 2. Preemptive mode
    if (readyQueue.length === 0) {
      return running ? running.pid : null;
    }

    const candidates = [...readyQueue];
    if (running && running.state === 'Running') {
      candidates.push(running);
    }

    const sorted = candidates.sort((a, b) => {
      const prioA = a.priority ?? 1;
      const prioB = b.priority ?? 1;
      if (prioA !== prioB) {
        return prioA - prioB;
      }
      // Prefer running process on ties to prevent unnecessary preemption
      if (running) {
        if (a.pid === running.pid) return -1;
        if (b.pid === running.pid) return 1;
      }
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return comparePid(a.pid, b.pid);
    });

    return sorted[0].pid;
  }
}
