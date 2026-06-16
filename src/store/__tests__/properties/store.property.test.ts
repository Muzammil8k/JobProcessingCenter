import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { useSimulationStore } from '../../simulationStore';
import type { AlgorithmConfig } from '../../../engine/types';

describe('simulationStore Property Tests', () => {
  beforeEach(() => {
    useSimulationStore.getState().resetSimulation();
    useSimulationStore.setState({
      processDefinitions: [],
      algorithmConfig: { algorithmId: 'FCFS', mode: 'NonPreemptive' },
      speed: 1.0,
      comparisonMode: false,
      comparisonResults: null,
    });
  });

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

  // Feature: job-processing-center, Property 2: PID Uniqueness After Any Sequence of Additions and Removals
  // **Validates: Requirements 1.2**
  it('should guarantee PID uniqueness after any sequence of add and remove operations', () => {
    const opsArb = fc.array(
      fc.oneof(
        fc.record({ type: fc.constant('add') }),
        fc.record({ type: fc.constant('remove'), pidIndex: fc.integer({ min: 0, max: 25 }) })
      ),
      { minLength: 1, maxLength: 50 }
    );

    fc.assert(
      fc.property(opsArb, (ops) => {
        // Reset the store for this property run
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: [] });

        ops.forEach((op) => {
          const state = useSimulationStore.getState();
          if (op.type === 'add') {
            state.addProcess();
          } else {
            const defs = state.processDefinitions;
            if (defs.length > 0) {
              const idx = op.pidIndex! % defs.length;
              state.removeProcess(defs[idx].pid);
            }
          }

          // Check PID uniqueness
          const currentDefs = useSimulationStore.getState().processDefinitions;
          const pids = currentDefs.map((p) => p.pid);
          const uniquePids = new Set(pids);
          expect(uniquePids.size).toBe(pids.length);
        });
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 4: Algorithm Change Resets Simulation State Without Losing Process Definitions
  // **Validates: Requirements 2.5**
  it('should guarantee algorithm configuration change resets simulation but preserves process definitions', () => {
    fc.assert(
      fc.property(processesArb, configArb, configArb, (processes, config1, config2) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config1 });

        // Start and run a few steps if valid
        useSimulationStore.getState().startSimulation();
        const startStatus = useSimulationStore.getState().status;
        if (startStatus === 'running') {
          useSimulationStore.getState().stepSimulation();
          useSimulationStore.getState().stepSimulation();
        }

        // Change algorithm configuration
        useSimulationStore.getState().setAlgorithmConfig(config2);

        const state = useSimulationStore.getState();
        expect(state.algorithmConfig).toEqual(config2);
        expect(state.status).toBe('idle');
        expect(state.currentTick).toBeNull();
        expect(state.error).toBeNull();
        expect(state.processDefinitions).toEqual(processes);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 5: Starting a Running Simulation Is a No-Op
  // **Validates: Requirements 3.3**
  it('should guarantee starting an already running simulation is a no-op', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config });

        useSimulationStore.getState().startSimulation();
        const state1 = { ...useSimulationStore.getState() };

        if (state1.status === 'running') {
          useSimulationStore.getState().startSimulation();
          const state2 = useSimulationStore.getState();
          
          expect(state2.status).toBe('running');
          expect(state2.currentTick).toEqual(state1.currentTick);
          expect(state2.processDefinitions).toEqual(state1.processDefinitions);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 6: Pause Preserves All Simulation State
  // **Validates: Requirements 3.4, 3.5**
  it('should guarantee pausing preserves the entire simulation state', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config });

        useSimulationStore.getState().startSimulation();
        if (useSimulationStore.getState().status === 'running') {
          useSimulationStore.getState().stepSimulation();
          
          if (useSimulationStore.getState().status === 'running') {
            const tickBeforePause = useSimulationStore.getState().currentTick;
            useSimulationStore.getState().pauseSimulation();
            
            const stateAfterPause = useSimulationStore.getState();
            expect(stateAfterPause.status).toBe('paused');
            expect(stateAfterPause.currentTick).toEqual(tickBeforePause);
          }
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 7: Step Advances the Clock by Exactly One
  // **Validates: Requirements 3.6**
  it('should guarantee stepSimulation increments clock by exactly one when simulation is active', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config });

        useSimulationStore.getState().startSimulation();
        if (useSimulationStore.getState().status === 'running') {
          useSimulationStore.getState().pauseSimulation();
          
          const clockBefore = useSimulationStore.getState().currentTick?.clock ?? 0;
          useSimulationStore.getState().stepSimulation();
          
          const clockAfter = useSimulationStore.getState().currentTick?.clock ?? 0;
          expect(clockAfter).toBe(clockBefore + 1);
        }
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 8: Reset Produces a Fully Clean Initial State
  // **Validates: Requirements 3.7**
  it('should guarantee resetSimulation yields a fully clean initial state', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config });

        useSimulationStore.getState().startSimulation();
        if (useSimulationStore.getState().status === 'running') {
          useSimulationStore.getState().stepSimulation();
        }

        useSimulationStore.getState().resetSimulation();
        const state = useSimulationStore.getState();
        expect(state.status).toBe('idle');
        expect(state.currentTick).toBeNull();
        expect(state.error).toBeNull();
        expect(state.fieldErrors).toEqual({});
        expect(state.globalErrors).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 15: Export Button Is Enabled If and Only If the Log Is Non-Empty
  // **Validates: Requirements 6.5**
  it('should guarantee export button eligibility tracks event log presence', () => {
    fc.assert(
      fc.property(processesArb, configArb, (processes, config) => {
        useSimulationStore.getState().resetSimulation();
        useSimulationStore.setState({ processDefinitions: processes, algorithmConfig: config });

        // Initially, log is empty, so export should be disabled
        const tick1 = useSimulationStore.getState().currentTick;
        const enabled1 = tick1 !== null && tick1.eventLog.length > 0;
        expect(enabled1).toBe(false);

        // Start simulation
        useSimulationStore.getState().startSimulation();
        const tick2 = useSimulationStore.getState().currentTick;
        
        const enabled2 = tick2 !== null && tick2.eventLog.length > 0;
        // Since there are processes, startSimulation admits processes and logs events at T=0 only if some process arrived at T=0
        const hasArrivalAtZero = processes.some((p) => p.arrivalTime === 0);
        expect(enabled2).toBe(hasArrivalAtZero);

        // Clear the event log
        useSimulationStore.getState().clearEventLog();
        const tick3 = useSimulationStore.getState().currentTick;
        const enabled3 = tick3 !== null && tick3.eventLog.length > 0;
        expect(enabled3).toBe(false);
      }),
      { numRuns: 100 }
    );
  });
});
