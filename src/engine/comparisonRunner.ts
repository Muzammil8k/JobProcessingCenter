import type { ProcessDefinition, AlgorithmId, AggregateMetrics } from './types';
import { SchedulerEngineImpl } from './schedulerEngine';

/**
 * Runs the current set of processes through all four CPU scheduling algorithms synchronously.
 * Returns the aggregate metrics computed for each run.
 */
export function runComparison(
  processes: ProcessDefinition[],
  defaultQuantum = 2
): Record<AlgorithmId, AggregateMetrics> {
  const algorithms: { id: AlgorithmId; config: any }[] = [
    { id: 'FCFS', config: { algorithmId: 'FCFS', mode: 'NonPreemptive' } },
    { id: 'SJF', config: { algorithmId: 'SJF', mode: 'NonPreemptive' } },
    {
      id: 'RoundRobin',
      config: { algorithmId: 'RoundRobin', mode: 'Preemptive', timeQuantum: defaultQuantum },
    },
    { id: 'Priority', config: { algorithmId: 'Priority', mode: 'NonPreemptive' } },
  ];

  const results = {} as Record<AlgorithmId, AggregateMetrics>;

  algorithms.forEach(({ id, config }) => {
    const engine = new SchedulerEngineImpl();
    // Deep clone the process list to avoid shared state mutations across engine runs
    const clonedProcesses = processes.map((p) => ({ ...p }));
    engine.init(clonedProcesses, config);

    let safetyCounter = 0;
    while (!engine.isComplete() && safetyCounter++ < 10000) {
      engine.tick();
    }

    results[id] = engine.computeMetrics();
  });

  return results;
}
