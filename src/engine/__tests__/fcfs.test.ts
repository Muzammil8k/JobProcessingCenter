import { describe, it, expect } from 'vitest';
import { FCFSAlgorithm } from '../algorithms/fcfs';
import type { ProcessSnapshot } from '../types';

describe('FCFS scheduling algorithm', () => {
  const fcfs = new FCFSAlgorithm();

  it('should return null when ready queue is empty and nothing is running', () => {
    expect(fcfs.selectNext([], null, 0)).toBeNull();
  });

  it('should return the running process if one is already running', () => {
    const running: ProcessSnapshot = {
      pid: 'P1',
      state: 'Running',
      remainingBurst: 3,
      arrivalTime: 0,
      burstTime: 5,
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
        arrivalTime: 1,
        burstTime: 3,
        firstCpuTime: null,
        completionTime: null,
        waitingTime: null,
        turnaroundTime: null,
        responseTime: null,
      },
    ];
    expect(fcfs.selectNext(readyQueue, running, 5)).toBe('P1');
  });

  it('should choose the process with the earliest arrival time when CPU is free', () => {
    const readyQueue: ProcessSnapshot[] = [
      {
        pid: 'P2',
        state: 'Ready',
        remainingBurst: 4,
        arrivalTime: 2,
      } as any,
      {
        pid: 'P1',
        state: 'Ready',
        remainingBurst: 5,
        arrivalTime: 1,
      } as any,
      {
        pid: 'P3',
        state: 'Ready',
        remainingBurst: 2,
        arrivalTime: 3,
      } as any,
    ];
    expect(fcfs.selectNext(readyQueue, null, 4)).toBe('P1');
  });

  it('should tie-break by numerical PID order if arrival times are identical', () => {
    const readyQueue: ProcessSnapshot[] = [
      {
        pid: 'P10',
        state: 'Ready',
        remainingBurst: 4,
        arrivalTime: 2,
      } as any,
      {
        pid: 'P2',
        state: 'Ready',
        remainingBurst: 5,
        arrivalTime: 2,
      } as any,
      {
        pid: 'P3',
        state: 'Ready',
        remainingBurst: 2,
        arrivalTime: 2,
      } as any,
    ];
    expect(fcfs.selectNext(readyQueue, null, 4)).toBe('P2');
  });
});
