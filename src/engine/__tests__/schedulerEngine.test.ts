import { describe, it, expect } from 'vitest';
import { SchedulerEngineImpl } from '../schedulerEngine';
import type { ProcessDefinition, AlgorithmConfig } from '../types';

describe('SchedulerEngine', () => {
  it('should run FCFS scheduling correctly with 3 known processes', () => {
    const engine = new SchedulerEngineImpl();
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 3 },
      { pid: 'P2', arrivalTime: 1, burstTime: 2 },
      { pid: 'P3', arrivalTime: 4, burstTime: 1 },
    ];
    const config: AlgorithmConfig = { algorithmId: 'FCFS', mode: 'NonPreemptive' };

    engine.init(processes, config);

    // Initial state check (clock = 0)
    let tick = engine.tick(); // Tick 1: runs [0, 1]
    expect(tick.clock).toBe(1);
    expect(tick.runningPid).toBe('P1');

    tick = engine.tick(); // Tick 2: runs [1, 2]
    expect(tick.clock).toBe(2);
    expect(tick.runningPid).toBe('P1');

    tick = engine.tick(); // Tick 3: runs [2, 3] -> P1 terminates at 3
    expect(tick.clock).toBe(3);
    expect(tick.runningPid).toBe(null); // P1 terminated, next selection runs in next tick

    tick = engine.tick(); // Tick 4: runs [3, 4] -> P2 starts running
    expect(tick.clock).toBe(4);
    expect(tick.runningPid).toBe('P2'); // P2 running

    tick = engine.tick(); // Tick 5: runs [4, 5] -> P2 terminates at 5
    expect(tick.clock).toBe(5);
    expect(tick.runningPid).toBe(null); // P2 terminated

    tick = engine.tick(); // Tick 6: runs [5, 6] -> P3 starts running and terminates at 6
    expect(tick.clock).toBe(6);
    expect(tick.runningPid).toBe(null); // P3 terminated

    expect(engine.isComplete()).toBe(true);

    // Verify Gantt
    // P1: [0, 3], P2: [3, 5], P3: [5, 6]
    // Wait, why P3 runs [5, 6]? P3 burstTime = 1.
    // Let's trace P3 execution:
    // P3 arrived at 4 (Ready). P2 ran [3, 5] (completes at 5).
    // At clock=5, runningPid is null. P3 starts running. Runs [5, 6]. Remaining burst of P3 becomes 0.
    // P3 terminates at 6.
    // Wait, why did clock become 7 in my test?
    // Let's check:
    // Tick 1 [0, 1]: P1 running. Remaining burst = 2.
    // Tick 2 [1, 2]: P1 running. Remaining burst = 1.
    // Tick 3 [2, 3]: P1 running. Remaining burst = 0. Terminates. clock=3. runningPid=null.
    // Tick 4 [3, 4]: P2 running. Remaining burst = 1.
    // Tick 5 [4, 5]: P2 running. Remaining burst = 0. Terminates. clock=5. runningPid=null.
    // Tick 6 [5, 6]: P3 running. Remaining burst = 0. Terminates. clock=6. runningPid=null.
    // Wait! Let's check: P3 starts running at tick 6 (clock=5), remainingBurst decrements from 1 to 0. Clock becomes 6.
    // Then runningProc.remainingBurst === 0, so it transitions to Terminated at clock=6.
    // So engine.isComplete() becomes true at clock=6!
    // Yes! Let's check if tick 6 was the last tick.
    // Let's run a loop until completion instead of hardcoding steps:
    engine.init(processes, config);
    let limit = 0;
    while (!engine.isComplete() && limit++ < 20) {
      engine.tick();
    }

    expect(engine.isComplete()).toBe(true);

    const metrics = engine.computeMetrics();
    // P1: AT=0, BT=3, CT=3 -> TAT=3, WT=0, RT=0
    // P2: AT=1, BT=2, CT=5 -> TAT=4, WT=2, RT=2
    // P3: AT=4, BT=1, CT=6 -> TAT=2, WT=1, RT=1
    // Totals: WT = 3, TAT = 9, RT = 3
    // Averages: WT = 1, TAT = 3, RT = 1
    expect(metrics.totalWaitingTime).toBe(3);
    expect(metrics.avgWaitingTime).toBe(1);
    expect(metrics.avgTurnaroundTime).toBe(3);
    expect(metrics.avgResponseTime).toBe(1);
  });

  it('should handle CPU idle periods correctly', () => {
    const engine = new SchedulerEngineImpl();
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 2, burstTime: 2 },
    ];
    const config: AlgorithmConfig = { algorithmId: 'FCFS', mode: 'NonPreemptive' };

    engine.init(processes, config);

    // Initial state: clock = 0.
    // Tick 1 [0, 1]: no process ready. CPU is idle.
    let tick = engine.tick();
    expect(tick.clock).toBe(1);
    expect(tick.runningPid).toBeNull();
    expect(tick.ganttSegments[0].pid).toBe('Idle');

    // Tick 2 [1, 2]: no process ready. CPU is idle.
    tick = engine.tick();
    expect(tick.clock).toBe(2);
    expect(tick.runningPid).toBeNull();

    // Tick 3 [2, 3]: P1 arrives at 2. Starts running.
    tick = engine.tick();
    expect(tick.clock).toBe(3);
    expect(tick.runningPid).toBe('P1');

    // Tick 4 [3, 4]: P1 finishes.
    tick = engine.tick();
    expect(tick.clock).toBe(4);
    expect(engine.isComplete()).toBe(true);

    // Gantt: Idle [0, 2], P1 [2, 4]
    expect(tick.ganttSegments).toHaveLength(2);
    expect(tick.ganttSegments[0].pid).toBe('Idle');
    expect(tick.ganttSegments[0].endTime).toBe(2);
    expect(tick.ganttSegments[1].pid).toBe('P1');
    expect(tick.ganttSegments[1].startTime).toBe(2);
    expect(tick.ganttSegments[1].endTime).toBe(4);

    const metrics = engine.computeMetrics();
    // Busy ticks = 2, total ticks = 4 -> CPU Utilization = 50%
    expect(metrics.cpuUtilization).toBe(50);
  });

  it('should run Round Robin with quantum preemption correctly', () => {
    const engine = new SchedulerEngineImpl();
    const processes: ProcessDefinition[] = [
      { pid: 'P1', arrivalTime: 0, burstTime: 4 },
      { pid: 'P2', arrivalTime: 1, burstTime: 2 },
    ];
    const config: AlgorithmConfig = { algorithmId: 'RoundRobin', mode: 'Preemptive', timeQuantum: 2 };

    engine.init(processes, config);

    while (!engine.isComplete()) {
      engine.tick();
    }

    // P1 runs [0, 2], P2 runs [2, 4] (completes), P1 runs [4, 6] (completes)
    // P1: CT=6, TAT=6, WT=2, RT=0
    // P2: CT=4, TAT=3, WT=1, RT=1
    const metrics = engine.computeMetrics();
    expect(metrics.avgWaitingTime).toBe(1.5);
    expect(metrics.avgTurnaroundTime).toBe(4.5);
  });
});
