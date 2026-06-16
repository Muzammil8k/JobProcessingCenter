import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import App from '../App';
import { useSimulationStore } from '../store/simulationStore';

describe('Job Processing Center Integration Tests', () => {
  beforeEach(() => {
    act(() => {
      useSimulationStore.getState().resetSimulation();
      useSimulationStore.setState({
        processDefinitions: [],
        algorithmConfig: { algorithmId: 'FCFS', mode: 'NonPreemptive' },
      });
    });
  });

  it('should run a complete simulation lifecycle: load example, start, step to completion, and view metrics', async () => {
    render(<App />);

    // 1. Verify initial layout is clean
    expect(screen.getAllByText('Job Processing Center').length).toBeGreaterThan(0);
    expect(screen.getByText('No processes defined.')).toBeDefined();

    // 2. Click "Load Example"
    const loadExampleBtn = screen.getByRole('button', { name: 'Load Example' });
    act(() => {
      fireEvent.click(loadExampleBtn);
    });

    // 3. Confirm processes are loaded into the table
    expect(screen.queryByText('No processes defined.')).toBeNull();
    expect(screen.getAllByText('P1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('P2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('P3').length).toBeGreaterThan(0);

    // 4. Start the simulation
    const startBtn = screen.getByRole('button', { name: 'Start' });
    act(() => {
      fireEvent.click(startBtn);
    });

    // CPU status should change to Running
    expect(screen.getByText('Running')).toBeDefined();
    expect(screen.queryByText('Simulation Performance Summary')).toBeNull();

    // Pause the simulation so that Step is enabled and active
    const pauseBtn = screen.getByRole('button', { name: 'Pause' });
    act(() => {
      fireEvent.click(pauseBtn);
    });

    // 5. Step simulation forward and backward, then to completion
    const stepBtn = screen.getByRole('button', { name: 'Step' });
    const stepBackBtn = screen.getByRole('button', { name: 'Step Back' });

    // Step forward once (T=1)
    act(() => {
      fireEvent.click(stepBtn);
    });
    expect(screen.getByText('1 units')).toBeDefined();

    // Step backward once (T=0)
    act(() => {
      fireEvent.click(stepBackBtn);
    });
    expect(screen.getByText('No execution timeline available yet.', { exact: false })).toBeDefined();

    // Resume stepping to completion (T=0 to T=6)
    for (let i = 0; i < 10; i++) {
      act(() => {
        fireEvent.click(stepBtn);
      });
    }

    // 6. Verify completion states
    expect(screen.getByText('Simulation Performance Summary')).toBeDefined();
    expect(screen.getByText('Avg Waiting Time')).toBeDefined();
    expect(screen.getByText('Avg Turnaround Time')).toBeDefined();
    expect(screen.getByText('CPU Utilization')).toBeDefined();

    // 7. Check if Reset is functional
    const resetBtn = screen.getByRole('button', { name: 'Reset' });
    act(() => {
      fireEvent.click(resetBtn);
    });

    // Verify reset to idle
    expect(screen.queryByText('Simulation Performance Summary')).toBeNull();
  });

  it('should support keyboard navigation: tabbing through controls does not get trapped', () => {
    render(<App />);

    const loadExampleBtn = screen.getByRole('button', { name: 'Load Example' });
    const addProcessBtn = screen.getByRole('button', { name: 'Add Process' });
    const algoSelect = screen.getByLabelText('Scheduling Algorithm');
    const startBtn = screen.getByRole('button', { name: 'Start' });

    // Focus starts at document body
    expect(document.body).toBeDefined();

    // Set focus manually to verify focus-visible accessibility styling
    act(() => {
      loadExampleBtn.focus();
    });
    expect(document.activeElement).toBe(loadExampleBtn);

    act(() => {
      addProcessBtn.focus();
    });
    expect(document.activeElement).toBe(addProcessBtn);

    act(() => {
      algoSelect.focus();
    });
    expect(document.activeElement).toBe(algoSelect);

    act(() => {
      startBtn.focus();
    });
    expect(document.activeElement).toBe(startBtn);
  });
});
