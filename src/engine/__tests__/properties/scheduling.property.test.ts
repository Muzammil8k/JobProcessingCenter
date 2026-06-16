import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { SchedulerEngineImpl } from '../../schedulerEngine';
import type { AlgorithmConfig } from '../../types';
import { comparePid } from '../../utils';

describe('SchedulerEngine Scheduling Invariants Property Tests', () => {
  // Helper to generate unique process lists
  const processesArb = fc.array(
    fc.record({
      arrivalTime: fc.integer({ min: 0, max: 20 }),
      burstTime: fc.integer({ min: 1, max: 10 }),
      priority: fc.integer({ min: 1, max: 10 }),
    }),
    { minLength: 1, maxLength: 20 }
  ).map((arr) =>
    arr.map((item, idx) => ({
      pid: `P${idx + 1}`,
      arrivalTime: item.arrivalTime,
      burstTime: item.burstTime,
      priority: item.priority,
    }))
  );

  // Helper to generate a random algorithm config
  const configArb = fc.oneof(
    fc.constant<AlgorithmConfig>({ algorithmId: 'FCFS', mode: 'NonPreemptive' }),
    fc.constant<AlgorithmConfig>({ algorithmId: 'SJF', mode: 'NonPreemptive' }),
    fc.constant<AlgorithmConfig>({ algorithmId: 'SJF', mode: 'Preemptive' }),
    fc.constant<AlgorithmConfig>({ algorithmId: 'Priority', mode: 'NonPreemptive' }),
    fc.constant<AlgorithmConfig>({ algorithmId: 'Priority', mode: 'Preemptive' }),
    fc.integer({ min: 1, max: 5 }).map<AlgorithmConfig>((q) => ({
      algorithmId: 'RoundRobin',
      mode: 'Preemptive',
      timeQuantum: q,
    }))
  );

  // Feature: job-processing-center, Property 11: Running PID Is Never Simultaneously in the Ready Queue
  // **Validates: Requirements 4.3**
  it('should guarantee runningPid is never in the readyQueue at any tick', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        const engine = new SchedulerEngineImpl();
        engine.init(processes, config);

        let tick = engine.tick();
        while (!engine.isComplete()) {
          if (tick.runningPid !== null) {
            expect(tick.readyQueue).not.toContain(tick.runningPid);
          }
          tick = engine.tick();
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 12: Metric Formulas Are Correct for Every Terminated Process
  // **Validates: Requirements 5.3, 8.1**
  it('should guarantee WT/TAT/RT formulas hold exactly for all terminated processes', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        const engine = new SchedulerEngineImpl();
        engine.init(processes, config);

        let tick = engine.tick();
        while (!engine.isComplete()) {
          tick = engine.tick();
        }

        // Run has completed. Verify metrics for all processes.
        tick.processes.forEach((p) => {
          expect(p.state).toBe('Terminated');
          expect(p.completionTime).not.toBeNull();
          expect(p.firstCpuTime).not.toBeNull();

          const ct = p.completionTime!;
          const at = p.arrivalTime;
          const bt = p.burstTime;
          const fct = p.firstCpuTime!;

          expect(p.turnaroundTime).toBe(ct - at);
          expect(p.waitingTime).toBe(ct - at - bt);
          expect(p.responseTime).toBe(fct - at);
        });
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 10: Ready Queue Order Matches the Active Algorithm's Scheduling Key
  // **Validates: Requirements 4.1, 4.4**
  it('should guarantee readyQueue matches the active algorithm key ordering', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        const engine = new SchedulerEngineImpl();
        engine.init(processes, config);

        let tick = engine.tick();
        while (!engine.isComplete()) {
          const readyProcs = tick.processes.filter((p) => p.state === 'Ready');
          const pidsInQueue = tick.readyQueue;

          expect(pidsInQueue.length).toBe(readyProcs.length);

          if (config.algorithmId === 'FCFS') {
            // FCFS: arrivalTime, tie-break PID
            const expected = [...readyProcs].sort((a, b) => {
              if (a.arrivalTime !== b.arrivalTime) {
                return a.arrivalTime - b.arrivalTime;
              }
              return comparePid(a.pid, b.pid);
            }).map(p => p.pid);
            expect(pidsInQueue).toEqual(expected);
          } else if (config.algorithmId === 'SJF') {
            // SJF: remainingBurst, arrivalTime, PID
            const expected = [...readyProcs].sort((a, b) => {
              if (a.remainingBurst !== b.remainingBurst) {
                return a.remainingBurst - b.remainingBurst;
              }
              if (a.arrivalTime !== b.arrivalTime) {
                return a.arrivalTime - b.arrivalTime;
              }
              return comparePid(a.pid, b.pid);
            }).map(p => p.pid);
            expect(pidsInQueue).toEqual(expected);
          } else if (config.algorithmId === 'Priority') {
            // Priority: priority value, arrivalTime, PID
            const expected = [...readyProcs].sort((a, b) => {
              const prioA = a.priority ?? 1;
              const prioB = b.priority ?? 1;
              if (prioA !== prioB) {
                return prioA - prioB;
              }
              if (a.arrivalTime !== b.arrivalTime) {
                return a.arrivalTime - b.arrivalTime;
              }
              return comparePid(a.pid, b.pid);
            }).map(p => p.pid);
            expect(pidsInQueue).toEqual(expected);
          } else if (config.algorithmId === 'RoundRobin') {
            // For Round Robin, the readyQueue matches the order in which they will run (relative circular queue order).
            // We just ensure all ready PIDs are in the list.
            const readySet = new Set(readyProcs.map(p => p.pid));
            expect(pidsInQueue.every(pid => readySet.has(pid))).toBe(true);
          }

          tick = engine.tick();
        }
      }),
      { numRuns: 100 }
    );
  });
});
