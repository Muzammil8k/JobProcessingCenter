import { describe, it, expect } from 'vitest';
import {
  fmtArrival,
  fmtReadyQueue,
  fmtStarted,
  fmtResumed,
  fmtContextSwitch,
  fmtTerminated,
  fmtIdle,
} from '../eventLog';

describe('event log formatting utilities', () => {
  it('should format arrival correctly', () => {
    expect(fmtArrival(0, 'P1')).toBe('[T=0] Process P1 arrived');
    expect(fmtArrival(10, 'P2')).toBe('[T=10] Process P2 arrived');
  });

  it('should format ready queue entry correctly', () => {
    expect(fmtReadyQueue(1, 'P1')).toBe('[T=1] Process P1 entered Ready Queue');
  });

  it('should format CPU assignment start correctly', () => {
    expect(fmtStarted(2, 'P1')).toBe('[T=2] Process P1 started running');
  });

  it('should format CPU assignment resume correctly', () => {
    expect(fmtResumed(3, 'P1')).toBe('[T=3] Process P1 resumed running');
  });

  it('should format context switch correctly', () => {
    expect(fmtContextSwitch(4, 'P1', 'P2')).toBe('[T=4] Context Switch: P1 paused, P2 running');
  });

  it('should format process termination correctly', () => {
    expect(fmtTerminated(5, 'P1', 5, 2)).toBe('[T=5] Process P1 terminated (TAT=5, WT=2)');
  });

  it('should format CPU idle correctly', () => {
    expect(fmtIdle(6)).toBe('[T=6] CPU is idle');
  });
});
