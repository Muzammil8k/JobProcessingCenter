import { describe, it, expect } from 'vitest';
import { RoundRobinAlgorithm } from '../algorithms/roundRobin';
import type { ProcessSnapshot } from '../types';

describe('Round Robin scheduling algorithm', () => {
  it('should schedule processes in FIFO order with quantum preemption', () => {
    const rr = new RoundRobinAlgorithm(2);

    // Initial state: P1 and P2 in queue
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 4, arrivalTime: 0 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 3, arrivalTime: 1 } as any,
    ];

    // 1st tick: P1 starts running
    const next1 = rr.selectNext(readyQueue, null, 0);
    expect(next1).toBe('P1');

    // Prepare running state for P1 (it has run for 1 tick)
    const runningP1_tick1: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 3,
      burstTime: 4,
      arrivalTime: 0,
      firstCpuTime: 0,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    };
    const queueAfterTick1 = readyQueue.filter(p => p.pid !== 'P1');

    // 2nd tick: P1 has run 1 tick, continues running
    const next2 = rr.selectNext(queueAfterTick1, runningP1_tick1, 1);
    expect(next2).toBe('P1');

    // P1 has run 2 ticks. Quantum is 2, so it should be preempted
    const runningP1_tick2: ProcessSnapshot = {
      ...runningP1_tick1,
      remainingBurst: 2,
    };

    // 3rd tick: P1 preempted, P2 should start running
    const next3 = rr.selectNext(queueAfterTick1, runningP1_tick2, 2);
    expect(next3).toBe('P2');
  });

  it('should handle new arrivals at the end of the queue', () => {
    const rr = new RoundRobinAlgorithm(2);

    // P1 starts running
    const next1 = rr.selectNext([{ pid: 'P1', state: 'Ready', remainingBurst: 2, arrivalTime: 0 } as any], null, 0);
    expect(next1).toBe('P1');

    // In the next tick, P2 arrives
    const runningP1: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 1,
      burstTime: 2,
      arrivalTime: 0,
      firstCpuTime: 0,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    };
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P2', state: 'Ready', remainingBurst: 3, arrivalTime: 1 } as any,
    ];

    // P2 is appended to tail. P1 continues running since it has only run for 1 tick
    const next2 = rr.selectNext(readyQueue, runningP1, 1);
    expect(next2).toBe('P1');

    // Now P1 finishes its quantum (2 ticks)
    const runningP1_ended: ProcessSnapshot = {
      ...runningP1,
      remainingBurst: 0, // terminated!
    };
    const next3 = rr.selectNext(readyQueue, runningP1_ended, 2);
    // P1 is terminated, so P2 runs next
    expect(next3).toBe('P2');
  });

  it('should support resetQueue', () => {
    const rr = new RoundRobinAlgorithm(2);
    rr.selectNext([{ pid: 'P1', state: 'Ready', remainingBurst: 4, arrivalTime: 0 } as any], null, 0);
    rr.resetQueue();
    // After reset, queue should be empty, so P2 starts first if P1 is not ready
    const next = rr.selectNext([{ pid: 'P2', state: 'Ready', remainingBurst: 4, arrivalTime: 0 } as any], null, 0);
    expect(next).toBe('P2');
  });
});
