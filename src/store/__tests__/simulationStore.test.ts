import { describe, it, expect, beforeEach } from 'vitest';
import { useSimulationStore } from '../simulationStore';
import type { AlgorithmConfig } from '../../engine/types';

describe('simulationStore', () => {
  beforeEach(() => {
    // Reset Zustand store state before each test
    useSimulationStore.getState().resetSimulation();
    useSimulationStore.setState({
      processDefinitions: [],
      algorithmConfig: { algorithmId: 'FCFS', mode: 'NonPreemptive' },
      speed: 1.0,
      comparisonMode: false,
      comparisonResults: null,
    });
  });

  it('should auto-assign available PIDs and preserve uniqueness', () => {
    const store = useSimulationStore.getState();

    // Add 3 processes
    store.addProcess(); // Should be P1
    store.addProcess(); // Should be P2
    store.addProcess(); // Should be P3

    let defs = useSimulationStore.getState().processDefinitions;
    expect(defs.map(p => p.pid)).toEqual(['P1', 'P2', 'P3']);

    // Remove P2
    useSimulationStore.getState().removeProcess('P2');
    defs = useSimulationStore.getState().processDefinitions;
    expect(defs.map(p => p.pid)).toEqual(['P1', 'P3']);

    // Add another process -> should reuse the smallest available (P2)
    useSimulationStore.getState().addProcess();
    defs = useSimulationStore.getState().processDefinitions;
    // Order doesn't strictly matter for the test, but let's verify uniqueness and elements
    const pids = defs.map(p => p.pid);
    expect(pids).toContain('P1');
    expect(pids).toContain('P2');
    expect(pids).toContain('P3');
    expect(pids.length).toBe(3);
  });

  it('should reset simulation state but preserve process definitions on algorithm change', () => {
    const store = useSimulationStore.getState();
    store.addProcess({ arrivalTime: 0, burstTime: 3 });
    store.startSimulation(); // Starts the simulation (status = running)

    expect(useSimulationStore.getState().status).toBe('running');
    expect(useSimulationStore.getState().currentTick).not.toBeNull();

    // Change algorithm configuration
    const newConfig: AlgorithmConfig = { algorithmId: 'RoundRobin', mode: 'Preemptive', timeQuantum: 3 };
    useSimulationStore.getState().setAlgorithmConfig(newConfig);

    const state = useSimulationStore.getState();
    expect(state.algorithmConfig).toEqual(newConfig);
    expect(state.status).toBe('idle');
    expect(state.currentTick).toBeNull();
    expect(state.processDefinitions.length).toBe(1); // definitions preserved!
  });

  it('should guard startSimulation if status is already running', () => {
    const store = useSimulationStore.getState();
    store.addProcess({ arrivalTime: 0, burstTime: 3 });
    store.startSimulation();

    expect(useSimulationStore.getState().status).toBe('running');
    const firstTick = useSimulationStore.getState().currentTick;

    // Call startSimulation again
    useSimulationStore.getState().startSimulation();
    expect(useSimulationStore.getState().status).toBe('running');
    expect(useSimulationStore.getState().currentTick).toBe(firstTick); // unchanged
  });

  it('should set an error if stepSimulation is called when idle or complete', () => {
    const store = useSimulationStore.getState();
    expect(store.status).toBe('idle');

    store.stepSimulation();
    expect(useSimulationStore.getState().error).toBe('Simulation is not active or is already complete.');
  });

  it('should produce a clean initial state on resetSimulation', () => {
    const store = useSimulationStore.getState();
    store.addProcess({ arrivalTime: 0, burstTime: 3 });
    store.startSimulation();

    useSimulationStore.getState().resetSimulation();
    const state = useSimulationStore.getState();
    expect(state.status).toBe('idle');
    expect(state.currentTick).toBeNull();
    expect(state.error).toBeNull();
    expect(state.fieldErrors).toEqual({});
    expect(state.globalErrors).toEqual([]);
  });

  it('should clear the event log inside currentTick', () => {
    const store = useSimulationStore.getState();
    store.addProcess({ arrivalTime: 0, burstTime: 3 });
    store.startSimulation();

    // Ensure there are some entries in the log (arrivals logged at T=0)
    expect(useSimulationStore.getState().currentTick?.eventLog.length).toBeGreaterThan(0);

    useSimulationStore.getState().clearEventLog();
    expect(useSimulationStore.getState().currentTick?.eventLog).toEqual([]);
  });
});
