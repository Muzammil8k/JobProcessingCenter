import type { ProcessSnapshot } from '../types';
import type { SchedulerAlgorithm } from './base';
import { comparePid } from '../utils';

export class FCFSAlgorithm implements SchedulerAlgorithm {
  selectNext(
    readyQueue: ProcessSnapshot[],
    running: ProcessSnapshot | null,
    _clock: number
  ): string | null {
    // FCFS is non-preemptive: if a process is running, continue running it
    if (running && running.state === 'Running') {
      return running.pid;
    }

    if (readyQueue.length === 0) {
      return null;
    }

    // Pick first process by arrival time, tie-break by PID numerical order
    const sorted = [...readyQueue].sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return comparePid(a.pid, b.pid);
    });

    return sorted[0].pid;
  }
}
