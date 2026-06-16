import { describe, it, expect } from 'vitest';
import { SJFAlgorithm } from '../algorithms/sjf';
import type { ProcessSnapshot } from '../types';

describe('SJF scheduling algorithm (Non-Preemptive)', () => {
  const sjf = new SJFAlgorithm('NonPreemptive');

  it('should return null when ready queue is empty and nothing is running', () => {
    expect(sjf.selectNext([], null, 0)).toBeNull();
  });

  it('should return the running process even if a shorter job enters the ready queue', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 8,
      burstTime: 10,
      arrivalTime: 0,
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
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(sjf.selectNext(readyQueue, running, 2)).toBe('P1');
  });

  it('should choose the process with the shortest burstTime', () => {
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 5, burstTime: 5, arrivalTime: 0 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 2, burstTime: 2, arrivalTime: 1 } as any,
      { pid: 'P3', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 2 } as any,
    ];
    expect(sjf.selectNext(readyQueue, null, 2)).toBe('P2');
  });

  it('should tie-break by arrival time, then PID', () => {
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 2 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 1 } as any,
      { pid: 'P3', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 2 } as any,
    ];
    // P2 has earlier arrival time than P1 and P3 (1 vs 2)
    expect(sjf.selectNext(readyQueue, null, 2)).toBe('P2');

    const readyQueue2: ProcessSnapshot[] = [
      { pid: 'P3', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 2 } as any,
      { pid: 'P1', state: 'Ready', remainingBurst: 4, burstTime: 4, arrivalTime: 2 } as any,
    ];
    // Both arrived at 2, so tie-break by PID -> P1
    expect(sjf.selectNext(readyQueue2, null, 2)).toBe('P1');
  });
});

describe('SJF scheduling algorithm (Preemptive / SRTF)', () => {
  const srtf = new SJFAlgorithm('Preemptive');

  it('should preempt the running process if a strictly shorter job enters the ready queue', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 8,
      burstTime: 10,
      arrivalTime: 0,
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
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(srtf.selectNext(readyQueue, running, 2)).toBe('P2');
  });

  it('should not preempt the running process on a tie in remaining burst time', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 3,
      burstTime: 5,
      arrivalTime: 0,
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
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(srtf.selectNext(readyQueue, running, 2)).toBe('P1');
  });

  it('should choose the process with the shortest remaining burst time', () => {
    const readyQueue: ProcessSnapshot[] = [
      { pid: 'P1', state: 'Ready', remainingBurst: 5, burstTime: 5, arrivalTime: 0 } as any,
      { pid: 'P2', state: 'Ready', remainingBurst: 2, burstTime: 4, arrivalTime: 1 } as any,
      { pid: 'P3', state: 'Ready', remainingBurst: 3, burstTime: 3, arrivalTime: 2 } as any,
    ];
    expect(srtf.selectNext(readyQueue, null, 2)).toBe('P2');
  });
});
