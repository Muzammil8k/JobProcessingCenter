import type { ProcessDefinition, AlgorithmConfig, ValidationResult } from './types';

/**
 * Validates a number is an integer >= min.
 */
function isValidInteger(val: any, min: number): boolean {
  if (val === undefined || val === null || val === '') {
    return false;
  }
  const num = Number(val);
  return Number.isInteger(num) && num >= min;
}

/**
 * Validates process definitions and algorithm configuration before starting the simulation.
 */
export function validateProcessDefinitions(
  processes: ProcessDefinition[],
  config: AlgorithmConfig
): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const globalErrors: string[] = [];

  // 1. Process count validation (1 to 20 inclusive)
  if (processes.length === 0) {
    globalErrors.push('Simulation requires at least 1 process.');
  } else if (processes.length > 20) {
    globalErrors.push('Simulation supports a maximum of 20 processes.');
  }

  // 2. Validate individual processes
  processes.forEach((proc) => {
    // Arrival Time: non-negative integer (>= 0)
    if (!isValidInteger(proc.arrivalTime, 0)) {
      fieldErrors[`${proc.pid}.arrivalTime`] = 'Arrival time must be a non-negative integer (≥ 0).';
    }

    // Burst Time: positive integer (>= 1)
    if (!isValidInteger(proc.burstTime, 1)) {
      fieldErrors[`${proc.pid}.burstTime`] = 'Burst time must be a positive integer (≥ 1).';
    }

    // Priority: positive integer (>= 1) if Priority scheduling is active
    if (config.algorithmId === 'Priority') {
      if (!isValidInteger(proc.priority, 1)) {
        fieldErrors[`${proc.pid}.priority`] = 'Priority must be a positive integer (≥ 1).';
      }
    }
  });

  // 3. Validate Round Robin time quantum
  if (config.algorithmId === 'RoundRobin') {
    if (!isValidInteger(config.timeQuantum, 1)) {
      fieldErrors['timeQuantum'] = 'Time quantum must be a positive integer (≥ 1).';
    }
  }

  const valid = Object.keys(fieldErrors).length === 0 && globalErrors.length === 0;

  return {
    valid,
    fieldErrors,
    globalErrors,
  };
}
