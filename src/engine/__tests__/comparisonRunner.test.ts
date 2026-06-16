import { describe, it, expect } from 'vitest';
import { runComparison } from '../comparisonRunner';
import type { ProcessDefinition } from '../types';

describe('comparison runner utility', () => {
  it('should run comparison on all 4 algorithms and return metrics for each', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 4, priority: 2 },
      { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
      { pid: 'P3', arrivalTime: 2, burstTime: 1, priority: 3 },
    ];

    const results = runComparison(processes, 2);

    // Verify all 4 keys are present
    expect(results.FCFS).toBeDefined();
    expect(results.SJF).toBeDefined();
    expect(results.RoundRobin).toBeDefined();
    expect(results.Priority).toBeDefined();

    // Verify metrics are numbers (not NaN)
    const algorithms = ['FCFS', 'SJF', 'RoundRobin', 'Priority'] as const;
    algorithms.forEach((algo) => {
      const metric = results[algo];
      expect(metric.avgWaitingTime).toBeTypeOf('number');
      expect(isNaN(metric.avgWaitingTime)).toBe(false);

      expect(metric.avgTurnaroundTime).toBeTypeOf('number');
      expect(isNaN(metric.avgTurnaroundTime)).toBe(false);

      expect(metric.avgResponseTime).toBeTypeOf('number');
      expect(isNaN(metric.avgResponseTime)).toBe(false);

      expect(metric.cpuUtilization).toBeTypeOf('number');
      expect(isNaN(metric.cpuUtilization)).toBe(false);

      expect(metric.throughput).toBeTypeOf('number');
      expect(isNaN(metric.throughput)).toBe(false);
    });
  });

  it('should be fully deterministic', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 4, priority: 2 },
      { pid: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
    ];

    const run1 = runComparison(processes, 2);
    const run2 = runComparison(processes, 2);

    expect(run1).toEqual(run2);
  });
});
