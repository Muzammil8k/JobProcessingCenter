import { describe, it, expect } from 'vitest';
import { PriorityAlgorithm } from '../algorithms/priority';
import type { ProcessSnapshot } from '../types';

describe('Priority scheduling algorithm (Non-Preemptive)', () => {
  const prio = new PriorityAlgorithm('NonPreemptive');

  it('should return null when ready queue is empty and nothing is running', () => {
    expect(prio.selectNext([], null, 0)).toBeNull();
  });

  it('should return the running process even if a higher priority job enters the ready queue', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 8,
      burstTime: 10,
      arrivalTime: 0,
      priority: 3,
      firstCpuTime: 0,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    };
    const readyQueue: ProcessSnapshot[] = [
      {
        pid: 'P2',
        state: 'Ready',
        remainingBurst: 2,
        burstTime: 2,
        arrivalTime: 2,
        priority: 1, // higher priority (1 < 3)
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(prio.selectNext(readyQueue, running, 2)).toBe('P1');
  });

  it('should choose the process with the smallest priority value (highest priority)', () => {
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 5, arrivalTime: 0, priority: 4 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 2, arrivalTime: 1, priority: 2 } as any,
      { pid: 'P3', state: 'Ready', remainingBurst: 4, arrivalTime: 2, priority: 5 } as any,
    ];
    expect(prio.selectNext(readyQueue, null, 2)).toBe('P2');
  });

  it('should tie-break by arrival time, then PID', () => {
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 4, arrivalTime: 2, priority: 3 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 4, arrivalTime: 1, priority: 3 } as any,
      { pid: 'P3', state: 'Ready', remainingBurst: 4, arrivalTime: 2, priority: 3 } as any,
    ];
    // P2 has earlier arrival time
    expect(prio.selectNext(readyQueue, null, 2)).toBe('P2');

    const readyQueue2: ProcessSnapshot[] = [
      { pid: 'P3', state: 'Ready', remainingBurst: 4, arrivalTime: 2, priority: 3 } as any,
      { pid: 'P1', state: 'Ready', remainingBurst: 4, arrivalTime: 2, priority: 3 } as any,
    ];
    // Both arrived at 2, tie-break by PID -> P1
    expect(prio.selectNext(readyQueue2, null, 2)).toBe('P1');
  });
});

describe('Priority scheduling algorithm (Preemptive)', () => {
  const preemptivePrio = new PriorityAlgorithm('Preemptive');

  it('should preempt running process if a strictly higher priority (lower number) process arrives', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 8,
      burstTime: 10,
      arrivalTime: 0,
      priority: 3,
      firstCpuTime: 0,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    };
    const readyQueue: ProcessSnapshot[] = [
      {
        pid: 'P2',
        state: 'Ready',
        remainingBurst: 3,
        burstTime: 3,
        arrivalTime: 2,
        priority: 2, // strictly higher priority (2 < 3)
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(preemptivePrio.selectNext(readyQueue, running, 2)).toBe('P2');
  });

  it('should not preempt running process on equal priority', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 8,
      burstTime: 10,
      arrivalTime: 0,
      priority: 3,
      firstCpuTime: 0,
      completionTime: null,
      waitingTime: null,
      turnaroundTime: null,
      responseTime: null,
    };
    const readyQueue: ProcessSnapshot[] = [
      {
        pid: 'P2',
        state: 'Ready',
        remainingBurst: 3,
        burstTime: 3,
        arrivalTime: 2,
        priority: 3, // equal priority
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(preemptivePrio.selectNext(readyQueue, running, 2)).toBe('P1');
  });
});
