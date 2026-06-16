import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { runComparison } from '../../comparisonRunner';
import type { AlgorithmId, AggregateMetrics } from '../../types';

describe('SchedulerEngine Comparison Mode Property Tests', () => {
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

  // Helper to find algorithms with the minimum value for a metric
  function getBestAlgorithms(
    results: Record<AlgorithmId, AggregateMetrics>,
    metric: 'avgWaitingTime' | 'avgTurnaroundTime'
  ): AlgorithmId[] {
    const algos = Object.keys(results) as AlgorithmId[];
    const minVal = Math.min(...algos.map((id) => results[id][metric]));
    return algos.filter((id) => results[id][metric] === minVal);
  }

  // Feature: job-processing-center, Property 22: Comparison Mode Produces Results for All Four Algorithms
  // **Validates: Requirements 9.1, 9.2**
  it('should return valid non-null and non-NaN metrics for all 4 algorithms for any non-empty process set', () => {
    fc.assert(
      fc.property(processesArb, (processes) => {
        const results = runComparison(processes, 2);

        const algos: AlgorithmId[] = ['FCFS', 'SJF', 'RoundRobin', 'Priority'];
        algos.forEach((id) => {
          const m = results[id];
          expect(m).toBeDefined();
          
          expect(m.totalWaitingTime).toBeTypeOf('number');
          expect(isNaN(m.totalWaitingTime)).toBe(false);

          expect(m.avgWaitingTime).toBeTypeOf('number');
          expect(isNaN(m.avgWaitingTime)).toBe(false);

          expect(m.totalTurnaroundTime).toBeTypeOf('number');
          expect(isNaN(m.totalTurnaroundTime)).toBe(false);

          expect(m.avgTurnaroundTime).toBeTypeOf('number');
          expect(isNaN(m.avgTurnaroundTime)).toBe(false);

          expect(m.avgResponseTime).toBeTypeOf('number');
          expect(isNaN(m.avgResponseTime)).toBe(false);

          expect(m.cpuUtilization).toBeTypeOf('number');
          expect(isNaN(m.cpuUtilization)).toBe(false);
          expect(m.cpuUtilization).toBeGreaterThanOrEqual(0);
          expect(m.cpuUtilization).toBeLessThanOrEqual(100);

          expect(m.throughput).toBeTypeOf('number');
          expect(isNaN(m.throughput)).toBe(false);
          expect(m.throughput).toBeGreaterThanOrEqual(0);
        });
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 23: Comparison Best-Column Highlight Covers All Tied Minimums
  // **Validates: Requirements 9.4**
  it('should guarantee that identifying the best algorithm(s) covers all tied minimum columns exactly', () => {
    fc.assert(
      fc.property(processesArb, (processes) => {
        const results = runComparison(processes, 2);

        // Verify WT highlights
        const bestWT = getBestAlgorithms(results, 'avgWaitingTime');
        expect(bestWT.length).toBeGreaterThanOrEqual(1);
        
        // Assert that every algorithm in bestWT has the same minimum waiting time
        const minWT = results[bestWT[0]].avgWaitingTime;
        bestWT.forEach((id) => {
          expect(results[id].avgWaitingTime).toBe(minWT);
        });
        
        // Assert that any algorithm NOT in bestWT has a strictly larger waiting time
        const otherWTAlgos = (Object.keys(results) as AlgorithmId[]).filter(id => !bestWT.includes(id));
        otherWTAlgos.forEach((id) => {
          expect(results[id].avgWaitingTime).toBeGreaterThan(minWT);
        });

        // Verify TAT highlights
        const bestTAT = getBestAlgorithms(results, 'avgTurnaroundTime');
        expect(bestTAT.length).toBeGreaterThanOrEqual(1);

        // Assert that every algorithm in bestTAT has the same minimum turnaround time
        const minTAT = results[bestTAT[0]].avgTurnaroundTime;
        bestTAT.forEach((id) => {
          expect(results[id].avgTurnaroundTime).toBe(minTAT);
        });

        // Assert that any algorithm NOT in bestTAT has a strictly larger turnaround time
        const otherTATAlgos = (Object.keys(results) as AlgorithmId[]).filter(id => !bestTAT.includes(id));
        otherTATAlgos.forEach((id) => {
          expect(results[id].avgTurnaroundTime).toBeGreaterThan(minTAT);
        });
      }),
      { numRuns: 100 }
    );
  });
});
