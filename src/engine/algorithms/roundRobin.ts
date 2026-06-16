import type { ProcessSnapshot } from '../types';
import type { SchedulerAlgorithm } from './base';
import { comparePid } from '../utils';

export class RoundRobinAlgorithm implements SchedulerAlgorithm {
  private queue: string[] = [];
  private quantumUsed = 0;
  private lastRunningPid: string | null = null;

  private timeQuantum: number;

  constructor(timeQuantum: number) {
    this.timeQuantum = timeQuantum;
  }

  resetQueue(): void {
    this.queue = [];
    this.quantumUsed = 0;
    this.lastRunningPid = null;
  }

  selectNext(
    readyQueue: ProcessSnapshot[],
    running: ProcessSnapshot | null,
    _clock: number
  ): string | null {
    // 1. Determine all active processes (ready processes + running process if not terminated)
    const activeSnapshots = [...readyQueue];
    if (running && running.remainingBurst > 0) {
      activeSnapshots.push(running);
    }
    const activePids = new Set(activeSnapshots.map((s) => s.pid));

    // 2. Filter internal queue to only keep active processes
    this.queue = this.queue.filter((pid) => activePids.has(pid));

    // 3. Add new arrivals to the queue (sorted by arrivalTime, then PID)
    const newArrivals = activeSnapshots.filter((s) => !this.queue.includes(s.pid));
    if (newArrivals.length > 0) {
      newArrivals.sort((a, b) => {
        if (a.arrivalTime !== b.arrivalTime) {
          return a.arrivalTime - b.arrivalTime;
        }
        return comparePid(a.pid, b.pid);
      });
      newArrivals.forEach((s) => {
        this.queue.push(s.pid);
      });
    }

    // 4. Update quantum tracking for the running process
    if (running && running.remainingBurst > 0) {
      if (running.pid === this.lastRunningPid) {
        this.quantumUsed++;
      } else {
        this.quantumUsed = 1;
        this.lastRunningPid = running.pid;
      }
    } else {
      this.quantumUsed = 0;
      this.lastRunningPid = null;
    }

    // 5. If quantum is reached, preempt the running process by moving it to the tail
    if (
      running &&
      running.remainingBurst > 0 &&
      this.quantumUsed === this.timeQuantum
    ) {
      const idx = this.queue.indexOf(running.pid);
      if (idx !== -1) {
        this.queue.splice(idx, 1);
        this.queue.push(running.pid);
      }
      this.quantumUsed = 0;
      this.lastRunningPid = null;
    }

    // 6. Next scheduled process is the head of the queue
    return this.queue.length > 0 ? this.queue[0] : null;
  }
}
