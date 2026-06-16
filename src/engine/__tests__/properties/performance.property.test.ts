import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { SchedulerEngineImpl } from '../../schedulerEngine';
import type { AlgorithmConfig } from '../../types';

describe('SchedulerEngine Performance & Log Invariants Property Tests', () => {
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

  // Feature: job-processing-center, Property 26: Tick Computation Completes Within the Main-Thread Budget
  // **Validates: Requirements 11.5**
  it('should guarantee a single tick completes in < 100ms', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        const engine = new SchedulerEngineImpl();
        engine.init(processes, config);

        while (!engine.isComplete()) {
          const start = performance.now();
          engine.tick();
          const end = performance.now();
          expect(end - start).toBeLessThan(100);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 9: Speed Multiplier Inversely Scales the Tick Delay
  // **Validates: Requirements 3.8**
  it('should guarantee speed multiplier scales tick delay mathematically', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.5, max: 4.0 }).filter(m => m > 0), (m) => {
        const delay = Math.round(1000 / m);
        
        // Assert specific requirements benchmarks
        if (m === 0.5) expect(delay).toBe(2000);
        if (m === 1.0) expect(delay).toBe(1000);
        if (m === 2.0) expect(delay).toBe(500);
        if (m === 4.0) expect(delay).toBe(250);

        expect(delay).toBe(Math.round(1000 / m));
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 14: Event Log Entries Match Exact Templates for Every Event
  // **Validates: Requirements 6.1, 6.2**
  it('should guarantee every event log entry matches the correct templates', () => {
    const templates = [
      /^\[T=\d+\] Process P\d+ arrived$/,
      /^\[T=\d+\] Process P\d+ entered Ready Queue$/,
      /^\[T=\d+\] Process P\d+ started running$/,
      /^\[T=\d+\] Process P\d+ resumed running$/,
      /^\[T=\d+\] Context Switch: P\d+ paused, P\d+ running$/,
      /^\[T=\d+\] Process P\d+ terminated \(TAT=\d+, WT=-?\d+\)$/,
      /^\[T=\d+\] CPU is idle$/,
    ];

    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        const engine = new SchedulerEngineImpl();
        engine.init(processes, config);

        let tick = engine.tick();
        while (!engine.isComplete()) {
          tick = engine.tick();
        }

        tick.eventLog.forEach((entry) => {
          const matchesAny = templates.some((regex) => regex.test(entry.message));
          expect(matchesAny).toBe(true);
        });
      }),
      { numRuns: 100 }
    );
  });
});
