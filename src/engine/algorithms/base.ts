import type { ProcessSnapshot } from '../types';

export interface SchedulerAlgorithm {
  /**
   * Given the current ready queue and the currently running process,
   * select which PID should execute next (or null if queue is empty).
   */
  selectNext(
    readyQueue: ProcessSnapshot[],
    running: ProcessSnapshot | null,
    clock: number
  ): string | null;
}
