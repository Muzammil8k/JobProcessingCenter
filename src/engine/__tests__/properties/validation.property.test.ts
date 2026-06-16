import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { validateProcessDefinitions } from '../../validation';
import type { AlgorithmConfig } from '../../types';

describe('validation property-based tests', () => {
  const FCFSConfig: AlgorithmConfig = { algorithmId: 'FCFS', mode: 'NonPreemptive' };

  // Helper to generate a valid process definition
  const validProcessArb = fc.record({
    pid: fc.string({ minLength: 1 }),
    arrivalTime: fc.integer({ min: 0 }),
    burstTime: fc.integer({ min: 1 }),
  });

  // Feature: job-processing-center, Property 1: Input Validation Rejects Out-of-Range Process Counts
  // **Validates: Requirements 1.1, 1.6**
  it('should reject process lists with size outside [1, 20] and accept size inside [1, 20]', () => {
    fc.assert(
      fc.property(
        fc.array(validProcessArb),
        (processes) => {
          const result = validateProcessDefinitions(processes, FCFSConfig);
          const expectedValid = processes.length >= 1 && processes.length <= 20;
          if (expectedValid) {
            expect(result.valid).toBe(true);
            expect(result.globalErrors).toHaveLength(0);
          } else {
            expect(result.valid).toBe(false);
            expect(result.globalErrors.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: job-processing-center, Property 3: Process Field Validation Covers All Invalid Inputs
  // **Validates: Requirements 1.3, 1.6**
  it('should reject any process with invalid arrivalTime or burstTime', () => {
    // Generate a process with at least one invalid field
    const invalidProcessArb = fc.oneof(
      // Invalid arrival time (negative)
      fc.record({
        pid: fc.string({ minLength: 1 }),
        arrivalTime: fc.integer({ max: -1 }),
        burstTime: fc.integer({ min: 1 }),
      }),
      // Invalid arrival time (decimal)
      fc.record({
        pid: fc.string({ minLength: 1 }),
        arrivalTime: fc.double({ noNaN: true }).filter(d => !Number.isInteger(d) && d >= 0),
        burstTime: fc.integer({ min: 1 }),
      }),
      // Invalid burst time (<= 0)
      fc.record({
        pid: fc.string({ minLength: 1 }),
        arrivalTime: fc.integer({ min: 0 }),
        burstTime: fc.integer({ max: 0 }),
      }),
      // Invalid burst time (decimal)
      fc.record({
        pid: fc.string({ minLength: 1 }),
        arrivalTime: fc.integer({ min: 0 }),
        burstTime: fc.double({ noNaN: true }).filter(d => !Number.isInteger(d) && d >= 1),
      })
    );

    fc.assert(
      fc.property(
        // An array of size 1 to 20 where at least one process is invalid
        fc.integer({ min: 1, max: 20 }).chain(size =>
          fc.record({
            validProcs: fc.array(validProcessArb, { minLength: 0, maxLength: size - 1 }),
            invalidProc: invalidProcessArb,
          }).map(({ validProcs, invalidProc }) => {
            const procs = [...validProcs];
            const insertIdx = Math.floor(Math.random() * (procs.length + 1));
            procs.splice(insertIdx, 0, invalidProc as any);
            return procs;
          })
        ),
        (processes) => {
          const result = validateProcessDefinitions(processes, FCFSConfig);
          expect(result.valid).toBe(false);
          expect(Object.keys(result.fieldErrors).length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
