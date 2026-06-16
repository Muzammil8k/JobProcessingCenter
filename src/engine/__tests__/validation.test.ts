import { describe, it, expect } from 'vitest';
import { validateProcessDefinitions } from '../validation';
import type { ProcessDefinition, AlgorithmConfig } from '../types';

describe('validation utility', () => {
  const validFCFSConfig: AlgorithmConfig = { algorithmId: 'FCFS', mode: 'NonPreemptive' };
  const validRRConfig: AlgorithmConfig = { algorithmId: 'RoundRobin', mode: 'Preemptive', timeQuantum: 2 };
  const validPriorityConfig: AlgorithmConfig = { algorithmId: 'Priority', mode: 'NonPreemptive' };

  it('should pass for a valid set of processes and FCFS config', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 5 },
      { pid: 'P2', arrivalTime: 2, burstTime: 3 },
    ];
    const result = validateProcessDefinitions(processes, validFCFSConfig);
    expect(result.valid).toBe(true);
    expect(result.globalErrors).toHaveLength(0);
    expect(Object.keys(result.fieldErrors)).toHaveLength(0);
  });

  it('should reject empty process list', () => {
    const result = validateProcessDefinitions([], validFCFSConfig);
    expect(result.valid).toBe(false);
    expect(result.globalErrors).toContain('Simulation requires at least 1 process.');
  });

  it('should reject process list larger than 20 processes', () => {
    const processes: ProcessDefinition[] = Array.from({ length: 21 }, (_, i) => ({
      pid: `P${i + 1}`,
      arrivalTime: 0,
      burstTime: 1,
    }));
    const result = validateProcessDefinitions(processes, validFCFSConfig);
    expect(result.valid).toBe(false);
    expect(result.globalErrors).toContain('Simulation supports a maximum of 20 processes.');
  });

  it('should reject negative or non-integer arrival times', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: -1, burstTime: 5 },
      { pid: 'P2', arrivalTime: 2.5, burstTime: 3 },
      { pid: 'P3', arrivalTime: NaN, burstTime: 3 },
    ];
    const result = validateProcessDefinitions(processes, validFCFSConfig);
    expect(result.valid).toBe(false);
    expect(result.fieldErrors['P1.arrivalTime']).toBeDefined();
    expect(result.fieldErrors['P2.arrivalTime']).toBeDefined();
    expect(result.fieldErrors['P3.arrivalTime']).toBeDefined();
  });

  it('should reject non-positive or non-integer burst times', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 0 },
      { pid: 'P2', arrivalTime: 2, burstTime: -3 },
      { pid: 'P3', arrivalTime: 4, burstTime: 3.2 },
    ];
    const result = validateProcessDefinitions(processes, validFCFSConfig);
    expect(result.valid).toBe(false);
    expect(result.fieldErrors['P1.burstTime']).toBeDefined();
    expect(result.fieldErrors['P2.burstTime']).toBeDefined();
    expect(result.fieldErrors['P3.burstTime']).toBeDefined();
  });

  it('should validate priority only when algorithm is Priority', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 5, priority: 0 }, // invalid priority
      { pid: 'P2', arrivalTime: 2, burstTime: 3 },             // missing priority
    ];

    // FCFS config shouldn't validate priority
    const resultFCFS = validateProcessDefinitions(processes, validFCFSConfig);
    expect(resultFCFS.valid).toBe(true);

    // Priority config should reject both processes
    const resultPriority = validateProcessDefinitions(processes, validPriorityConfig);
    expect(resultPriority.valid).toBe(false);
    expect(resultPriority.fieldErrors['P1.priority']).toBeDefined();
    expect(resultPriority.fieldErrors['P2.priority']).toBeDefined();
  });

  it('should validate time quantum only when algorithm is Round Robin', () => {
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 5 },
    ];

    // FCFS config doesn't require quantum
    const resultFCFS = validateProcessDefinitions(processes, validFCFSConfig);
    expect(resultFCFS.valid).toBe(true);

    // RR config without quantum should fail
    const invalidRRConfig: AlgorithmConfig = { algorithmId: 'RoundRobin', mode: 'Preemptive' };
    const resultRR1 = validateProcessDefinitions(processes, invalidRRConfig);
    expect(resultRR1.valid).toBe(false);
    expect(resultRR1.fieldErrors['timeQuantum']).toBeDefined();

    // RR config with invalid quantum should fail
    const invalidRRConfig2: AlgorithmConfig = { algorithmId: 'RoundRobin', mode: 'Preemptive', timeQuantum: 0 };
    const resultRR2 = validateProcessDefinitions(processes, invalidRRConfig2);
    expect(resultRR2.valid).toBe(false);
    expect(resultRR2.fieldErrors['timeQuantum']).toBeDefined();

    // RR config with valid quantum should pass
    const resultRR3 = validateProcessDefinitions(processes, validRRConfig);
    expect(resultRR3.valid).toBe(true);
  });
});
