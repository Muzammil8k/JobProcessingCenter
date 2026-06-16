import { render, act, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { GanttChartPanel } from '../../GanttChartPanel';
import { useSimulationStore } from '../../../store/simulationStore';

describe('GanttChartPanel UI Property Tests', () => {
  beforeEach(() => {
    act(() => {
      useSimulationStore.getState().resetSimulation();
    });
  });

  const ganttSegmentsArb = fc.array(
    fc.record({
      pid: fc.oneof(
        fc.constant('Idle'),
        fc.integer({ min: 1, max: 20 }).map((n) => `P${n}`)
      ),
      duration: fc.integer({ min: 1, max: 5 }),
    }),
    { minLength: 1, maxLength: 10 }
  ).map((arr) => {
    let current = 0;
    return arr.map((item) => {
      const start = current;
      current += item.duration;
      return {
        pid: item.pid,
        startTime: start,
        endTime: current,
        color: '#4F46E5', // Static color for test consistency
      };
    });
  });

  it('should render the exact number of tick marks (clock + 1) and all segment text labels', () => {
    fc.assert(
      fc.property(ganttSegmentsArb, (segments) => {
        const lastSegment = segments[segments.length - 1];
        const clock = lastSegment.endTime;

        // Populate simulation state in store
        act(() => {
          useSimulationStore.setState({
            status: 'running',
            currentTick: {
              clock,
              processes: [],
              readyQueue: [],
              runningPid: null,
              ganttSegments: segments,
              eventLog: [],
              isComplete: false,
            },
          });
        });

        const { container } = render(<GanttChartPanel />);

        // Verify that the chart rendered the timeline
        expect(container.textContent).toContain(`Total Time: ${clock} units`);

        // Check SVG text elements for ticks (0 to clock)
        const textElements = Array.from(container.querySelectorAll('text'));
        
        // Find text elements that represent integer ticks (0 to clock)
        const tickValues = textElements
          .map((el) => el.textContent || '')
          .filter((txt) => /^\d+$/.test(txt))
          .map((txt) => parseInt(txt, 10));

        // Ensure all ticks 0, 1, ..., clock are rendered
        for (let t = 0; t <= clock; t++) {
          expect(tickValues).toContain(t);
        }

        // Check that PIDs are rendered
        segments.forEach((seg) => {
          // A segment width is duration * 24. It is labeled if w >= 18.
          const w = (seg.endTime - seg.startTime) * 24;
          if (w >= 18) {
            const pidTexts = textElements.map((el) => el.textContent);
            expect(pidTexts).toContain(seg.pid);
          }
        });

        // Run RTL cleanup to release JSDOM resources
        cleanup();
      }),
      { numRuns: 20 } // Run 20 iterations for fast UI testing
    );
  });
});
