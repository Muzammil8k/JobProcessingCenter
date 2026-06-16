# Design Document: Job Processing Center

## Overview

The Job Processing Center is a fully client-side, single-page web application (SPA) built for an Operating Systems course. It simulates CPU scheduling algorithms in real time, giving students an interactive, visual medium to observe how FCFS, SJF, Round Robin, and Priority Scheduling manage process execution.

All scheduling logic, state management, and rendering run in the browser — no server is required. The application is structured as a layered architecture: a pure-logic **Scheduler Engine** (framework-agnostic TypeScript), a **State Store** (reactive, observable), and a **UI Layer** (React components). This separation ensures that the scheduling algorithms are fully testable in isolation, independent of any DOM or rendering concerns.

### Key Design Goals

- **Educational clarity** — Every visual element (Gantt Chart, Ready Queue, Event Log, State Diagram) updates live so students can correlate each scheduling decision with its outcome.
- **Algorithm correctness** — Scheduling logic is pure and deterministic; given the same process set and algorithm, the simulation always produces the same output.
- **Testability** — The engine and all pure functions are tested with unit and property-based tests.
- **Accessibility and responsiveness** — WCAG 2.1 AA compliance across 768 px – 1920 px viewports.

---

## Architecture

The system is organized into four layers that communicate in one direction (engine → store → UI), with user actions flowing in the reverse direction through dispatched commands.

```
┌─────────────────────────────────────────────────────────┐
│                        UI Layer                          │
│  React Components: ProcessTable, ReadyQueue, GanttChart, │
│  EventLog, MetricsPanel, AlgorithmSelector, Controls     │
└────────────────────┬────────────────────────────────────┘
                     │ reads / subscribes
┌────────────────────▼────────────────────────────────────┐
│                     State Store                          │
│  Zustand store: SimulationState, ProcessState[], etc.    │
└────────────────────┬────────────────────────────────────┘
                     │ consumes & emits ticks
┌────────────────────▼────────────────────────────────────┐
│                  Scheduler Engine                        │
│  Pure TS: tick(), computeMetrics(), runComparison()      │
│  Algorithm modules: FCFS, SJF, RR, Priority              │
└────────────────────┬────────────────────────────────────┘
                     │ driven by
┌────────────────────▼────────────────────────────────────┐
│               Simulation Clock (useInterval)             │
│  Browser setInterval, speed-controlled tick rate         │
└─────────────────────────────────────────────────────────┘
```

### Technology Stack

| Concern | Choice | Rationale |
|---|---|---|
| Language | TypeScript | Type safety; engine types shared with UI |
| UI framework | React 18 | Component model, hooks for reactive state |
| State management | Zustand | Minimal boilerplate; selector-based subscriptions prevent unnecessary re-renders |
| Build tool | Vite | Fast HMR; straightforward config |
| Styling | Tailwind CSS | Utility-first; responsive breakpoints built in |
| Charts (Gantt / comparison bar) | Custom SVG / Canvas | Full control over layout; no third-party overhead |
| Testing — unit | Vitest | Same toolchain as Vite |
| Testing — property | fast-check | Mature PBT library for TypeScript/JavaScript |

---

## Components and Interfaces

### Component Tree

```
<App>
  ├── <Header>                    — Title, algorithm selector, mode toggle
  ├── <ProcessInputPanel>
  │     ├── <ProcessTable>        — Editable rows, add/remove, load example
  │     └── <QuantumInput>        — Visible only when Round Robin selected
  ├── <SimulationControlBar>      — Start / Pause / Resume / Step / Reset / Speed
  ├── <SimulationView>
  │     ├── <ReadyQueuePanel>     — Live ordered process cards + Running indicator
  │     ├── <ProcessStateTable>   — Color-coded state per process + metrics
  │     └── <GanttChartPanel>     — SVG timeline, scrollable when >60 units
  ├── <EventLogPanel>             — Scrollable log, Clear, Export
  ├── <MetricsPanel>              — Aggregate metrics (visible after completion)
  └── <ComparisonPanel>           — Side-by-side table + bar chart (comparison mode)
```

### Scheduler Engine Interface

```typescript
// engine/types.ts

export type ProcessState = 'New' | 'Ready' | 'Running' | 'Blocked' | 'Terminated';

export type AlgorithmId = 'FCFS' | 'SJF' | 'RoundRobin' | 'Priority';

export type SchedulingMode = 'Preemptive' | 'NonPreemptive';

export interface ProcessDefinition {
  pid: string;           // e.g. "P1"
  arrivalTime: number;   // ≥ 0
  burstTime: number;     // ≥ 1
  priority?: number;     // ≥ 1; required for Priority algorithm
}

export interface ProcessSnapshot {
  pid: string;
  state: ProcessState;
  remainingBurst: number;
  firstCpuTime: number | null;   // null until first scheduled
  completionTime: number | null; // null until Terminated
  waitingTime: number | null;
  turnaroundTime: number | null;
  responseTime: number | null;
}

export interface GanttSegment {
  pid: string | 'Idle';
  startTime: number;
  endTime: number;
  color: string;
}

export interface EventLogEntry {
  time: number;
  message: string;
}

export interface SimulationTick {
  clock: number;
  processes: ProcessSnapshot[];
  readyQueue: string[];            // ordered PIDs
  runningPid: string | null;
  ganttSegments: GanttSegment[];
  eventLog: EventLogEntry[];
  isComplete: boolean;
}

export interface AggregateMetrics {
  totalWaitingTime: number;
  avgWaitingTime: number;
  totalTurnaroundTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  cpuUtilization: number;   // 0–100
  throughput: number;       // processes / time unit
}

export interface AlgorithmConfig {
  algorithmId: AlgorithmId;
  mode: SchedulingMode;
  timeQuantum?: number;     // required for RoundRobin
}

export interface SchedulerEngine {
  /** Initialize or re-initialize the engine with a process set and algorithm. */
  init(processes: ProcessDefinition[], config: AlgorithmConfig): void;
  /** Advance simulation by one tick. Returns the new state snapshot. */
  tick(): SimulationTick;
  /** Returns whether the simulation has finished. */
  isComplete(): boolean;
  /** Compute aggregate metrics (only valid when isComplete() === true). */
  computeMetrics(): AggregateMetrics;
}
```

### Algorithm Module Interface

Each scheduling algorithm implements a common `SchedulerAlgorithm` interface, making it straightforward to add new algorithms later.

```typescript
// engine/algorithms/base.ts

export interface SchedulerAlgorithm {
  /**
   * Given the current ready queue and the currently running process,
   * select which PID should execute next (or null if queue is empty).
   */
  selectNext(
    readyQueue: ProcessSnapshot[],
    running: ProcessSnapshot | null,
    clock: number
  ): string | null;
}
```

Concrete implementations: `FCFSAlgorithm`, `SJFAlgorithm`, `RoundRobinAlgorithm`, `PriorityAlgorithm`.

### State Store Shape (Zustand)

```typescript
interface SimulationStore {
  // --- Input ---
  processDefinitions: ProcessDefinition[];
  algorithmConfig: AlgorithmConfig;

  // --- Runtime state ---
  status: 'idle' | 'running' | 'paused' | 'complete';
  currentTick: SimulationTick | null;

  // --- Comparison mode ---
  comparisonMode: boolean;
  comparisonResults: Record<AlgorithmId, AggregateMetrics> | null;

  // --- Actions ---
  addProcess(def: Omit<ProcessDefinition, 'pid'>): void;
  removeProcess(pid: string): void;
  updateProcess(pid: string, updates: Partial<ProcessDefinition>): void;
  loadExample(): void;
  setAlgorithmConfig(config: AlgorithmConfig): void;

  startSimulation(): void;
  pauseSimulation(): void;
  resumeSimulation(): void;
  stepSimulation(): void;
  resetSimulation(): void;
  setSpeed(multiplier: number): void;

  toggleComparisonMode(): void;
  clearEventLog(): void;
  exportEventLog(): void;
}
```

---

## Data Models

### ProcessDefinition

Immutable input provided by the user before the simulation starts.

| Field | Type | Constraints |
|---|---|---|
| `pid` | `string` | Auto-assigned; P1…P20 |
| `arrivalTime` | `number` | Non-negative integer ≥ 0 |
| `burstTime` | `number` | Positive integer ≥ 1 |
| `priority` | `number \| undefined` | Positive integer ≥ 1; required only for Priority Scheduling |

### ProcessSnapshot

Mutable runtime state; a new snapshot is created on every tick (immutable value semantics for testability).

| Field | Type | Description |
|---|---|---|
| `pid` | `string` | Process identifier |
| `state` | `ProcessState` | Current lifecycle state |
| `remainingBurst` | `number` | CPU units still needed |
| `firstCpuTime` | `number \| null` | Clock value when first given CPU |
| `completionTime` | `number \| null` | Clock value when terminated |
| `waitingTime` | `number \| null` | Computed on termination |
| `turnaroundTime` | `number \| null` | Computed on termination |
| `responseTime` | `number \| null` | Computed on termination |

### GanttSegment

Each segment represents a contiguous block of CPU time for one PID (or Idle).

| Field | Type | Description |
|---|---|---|
| `pid` | `string \| 'Idle'` | Owner of this segment |
| `startTime` | `number` | Inclusive start time unit |
| `endTime` | `number` | Exclusive end time unit |
| `color` | `string` | Hex color assigned to this PID |

The Gantt renderer merges consecutive segments with the same PID to avoid fragmentation in the visual output.

### EventLogEntry

| Field | Type | Description |
|---|---|---|
| `time` | `number` | Integer simulation clock value |
| `message` | `string` | Full formatted message string |

### Color Assignment

A deterministic palette of 20 visually distinct colors is pre-defined. On `init()`, the engine assigns `palette[index % 20]` to each process, guaranteeing consistency across the Gantt Chart, Ready Queue cards, and process table. Idle segments always use a fixed neutral color (e.g., `#D1D5DB` — Tailwind `gray-300`).

### Validation Model

```typescript
interface ValidationResult {
  valid: boolean;
  fieldErrors: Record<string, string>;  // field id → error message
  globalErrors: string[];
}
```

Validation runs client-side before `startSimulation()` is called. The validator checks:
- Process count 1–20
- `arrivalTime` is a non-negative integer
- `burstTime` is a positive integer
- `priority` is a positive integer (when Priority Scheduling is active)
- `timeQuantum` is a positive integer (when Round Robin is active)

---

## Scheduling Algorithms — Implementation Details

### Shared Tick Loop

The core simulation loop is the same for all algorithms:

```
tick():
  1. Advance clock by 1.
  2. Admit arrivals: move processes with arrivalTime === clock to Ready.
  3. Determine running process via algorithm.selectNext().
  4. Decrement runningProcess.remainingBurst by 1.
  5. If remainingBurst === 0, transition to Terminated; compute metrics.
  6. Emit Event Log entries for this tick.
  7. Extend GanttSegments.
  8. Build and return SimulationTick snapshot.
```

### FCFS (First Come First Serve)

- Non-preemptive only.
- `selectNext`: returns the head of the ready queue (ordered by `arrivalTime` ascending, with FIFO tie-breaking on PID order).
- No preemption: once a process is running, it continues until completion.

### SJF (Shortest Job First)

- Non-preemptive: `selectNext` picks the process with the smallest `burstTime` (tie: smallest `arrivalTime`, then PID).
- Preemptive (SRTF): on each tick, `selectNext` picks the process with the smallest `remainingBurst` — can displace the currently running process if a shorter job arrives.

### Round Robin

- Preemptive only.
- Maintains an internal circular queue (insertion order preserved).
- `selectNext`: returns the head of the circular queue; if the current process has used its `timeQuantum` ticks continuously, it is moved to the tail.
- The engine tracks `quantumUsed` per running process; resets on preemption or completion.

### Priority Scheduling

- Non-preemptive: `selectNext` picks the process with the smallest `priority` value (tie: smallest `arrivalTime`).
- Preemptive: on each tick, `selectNext` can displace the running process if a newly arrived process has a strictly lower priority number.

---

## State Management — Simulation Clock

The simulation clock is driven by a React hook (`useSimulationClock`) built on `setInterval`:

```typescript
// Speed: 0.5x = 2000ms, 1x = 1000ms, 2x = 500ms, 4x = 250ms
const delayMs = Math.round(1000 / speedMultiplier);
```

On each interval tick:
1. The hook calls `store.stepSimulation()`.
2. The store calls `engine.tick()`, merges the returned `SimulationTick` into the store.
3. React re-renders only the subscribed components (Zustand selector granularity).

The tick computation itself is synchronous and designed to complete in < 1 ms for ≤ 20 processes, well within the 100 ms main-thread budget from Requirement 11.5.

**Pause/Resume** simply clears and restarts the interval, preserving all engine state between ticks.

---

## Gantt Chart Rendering

The Gantt Chart is rendered as an SVG element:

- Each pixel maps to `PIXELS_PER_UNIT` (default: 40 px) on the time axis.
- Segments are `<rect>` elements with `fill` set to the process color.
- PID labels are `<text>` elements centered within each segment (hidden if segment width < 20 px).
- Time markers are `<line>` + `<text>` elements at every integer tick along the bottom axis.
- When simulation time > 60 units, the SVG width exceeds the container and a CSS `overflow-x: auto` wrapper enables horizontal scrolling.
- The chart auto-scrolls to the right edge during an active simulation via a `scrollLeft` update after each render.

---

## Algorithm Comparison Mode

When the user enters Comparison Mode:

1. The UI collects the current `processDefinitions`.
2. For each of the four algorithms (FCFS, SJF Non-Preemptive, Round Robin with default quantum=2, Priority Non-Preemptive), the engine is initialized and run synchronously to completion (no animation delay).
3. `computeMetrics()` is called for each run; results are stored in `comparisonResults`.
4. The `<ComparisonPanel>` renders:
   - A 5-column table (metric name + one column per algorithm).
   - A grouped bar chart (SVG) with two series (Avg WT, Avg TAT) per algorithm group.
5. The column(s) with the lowest Average Waiting Time and lowest Average TAT receive a highlight border (CSS class `ring-2 ring-green-500`).

Comparison runs are pure computations; they do not interact with the animation clock.

---

## Event Log

- Log entries are stored as `EventLogEntry[]` in the Zustand store.
- The `<EventLogPanel>` renders entries in a virtualized scrollable list (no virtualization needed for ≤ 20 processes × reasonable simulation length; can be added if needed).
- Auto-scroll is achieved via a `useEffect` that calls `element.scrollTop = element.scrollHeight` whenever the entry count changes.
- **Export**: calls `URL.createObjectURL(new Blob([text], { type: 'text/plain' }))` and programmatically clicks a hidden `<a>` element. Filename: `event-log-<ISO timestamp>.txt`.
- The "Export Log" button is rendered with `disabled` attribute when the log is empty.

---

## Error Handling

| Scenario | Handling |
|---|---|
| Invalid process input (missing/negative fields) | Inline validation errors adjacent to each field; Start button disabled until resolved |
| Start clicked while simulation running | Action silently ignored (no-op guard in store) |
| Resume with inconsistent state | Error indicator banner displayed; simulation stays paused |
| Step while not paused | Error indicator shown; no tick advance |
| Algorithm preemptive toggle not rendered within 2 s | Start button disabled; error message displayed until toggle renders |
| Export with empty log | Export button disabled; no file download triggered |
| Comparison mode with no processes | Comparison disabled; tooltip explains minimum 1 process required |

All user-visible errors use a consistent `<ErrorBanner>` component with a dismissible style and `role="alert"` for screen-reader announcements.

---

## Testing Strategy

### Unit Tests (Vitest)

- **Algorithm correctness**: Each algorithm module is tested with concrete process sets verifying queue ordering, preemption behavior, metric calculations.
- **Metric formulas**: `computeMetrics()` tested with known inputs and expected outputs.
- **Validation logic**: Field-level and form-level validation tested with valid/invalid boundary cases.
- **Event Log formatting**: Each event template tested for correct string output.
- **Gantt segment merging**: Consecutive same-PID segments are merged correctly.

Unit tests focus on concrete examples and specific edge cases. They are not exhaustive across the input space — property tests cover that.

### Property-Based Tests (fast-check)

Each property test runs a minimum of **100 iterations** with randomized inputs. Tests are tagged with:

```
// Feature: job-processing-center, Property N: <property text>
```

Property tests are organized in a dedicated `__tests__/properties/` directory, separate from unit tests.

### Integration Tests (Vitest + jsdom)

- Full simulation run through the store: `init → start → run to completion → verify metrics`.
- Comparison mode: four algorithms produce results for the same process set.
- UI control flow: pause → step → resume → reset state transitions.

### Accessibility Tests

- `axe-core` integration tests run against rendered components to verify WCAG 2.1 AA compliance (contrast, labels, ARIA roles).
- Keyboard navigation tested with `@testing-library/user-event`.

### Manual Testing Checklist

- Responsive layout at 768 px, 1024 px, 1280 px, 1920 px.
- Color contrast ratios verified with browser DevTools.
- Screen reader walkthrough (NVDA or VoiceOver) for key interactions.


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Input Validation Rejects Out-of-Range Process Counts

*For any* list of process definitions, the validator SHALL accept it if and only if the list contains between 1 and 20 entries (inclusive); any list with 0 or more than 20 entries SHALL be rejected and starting the simulation SHALL be blocked.

**Validates: Requirements 1.1, 1.6**

---

### Property 2: PID Uniqueness After Any Sequence of Additions and Removals

*For any* sequence of `addProcess` and `removeProcess` operations applied to the process table, all PIDs present in the resulting table SHALL be mutually distinct.

**Validates: Requirements 1.2**

---

### Property 3: Process Field Validation Covers All Invalid Inputs

*For any* process definition, the validator SHALL reject it if `arrivalTime` is a non-integer or negative, or if `burstTime` is a non-integer or less than 1; valid definitions (non-negative integer AT and positive integer BT) SHALL always pass validation.

**Validates: Requirements 1.3, 1.6**

---

### Property 4: Algorithm Change Resets Simulation State Without Losing Process Definitions

*For any* in-progress or completed simulation state, changing the selected algorithm SHALL result in the clock being reset to 0, the ready queue being empty, all process states set to 'New', all computed metrics cleared, and all Gantt segments cleared — while leaving the process definition table entirely unchanged.

**Validates: Requirements 2.5**

---

### Property 5: Starting a Running Simulation Is a No-Op

*For any* simulation in the 'running' status, calling `startSimulation()` again SHALL leave the clock value, process snapshots, ready queue order, and event log entries completely unchanged.

**Validates: Requirements 3.3**

---

### Property 6: Pause Preserves All Simulation State

*For any* running simulation, calling `pauseSimulation()` SHALL halt clock advancement while preserving the exact clock value, ready queue order, all process remaining burst times, all process states, and all event log entries as they were at the moment of the pause.

**Validates: Requirements 3.4, 3.5**

---

### Property 7: Step Advances the Clock by Exactly One

*For any* simulation in the 'paused' status with clock value `T`, calling `stepSimulation()` SHALL produce a new simulation state with clock value `T + 1`, all visualizations updated to reflect that single tick, and no other spurious state changes.

**Validates: Requirements 3.6**

---

### Property 8: Reset Produces a Fully Clean Initial State

*For any* simulation state (idle, running, paused, or complete), calling `resetSimulation()` SHALL produce a state where the clock equals 0, the Gantt chart is empty, the ready queue is empty, all process states are 'New', no Running indicator is displayed, and Pause/Resume/Step controls are disabled.

**Validates: Requirements 3.7**

---

### Property 9: Speed Multiplier Inversely Scales the Tick Delay

*For any* speed multiplier `m` in the range [0.5, 4], the computed tick delay SHALL equal `Math.round(1000 / m)` milliseconds (e.g., 0.5× → 2000 ms, 1× → 1000 ms, 2× → 500 ms, 4× → 250 ms).

**Validates: Requirements 3.8**

---

### Property 10: Ready Queue Order Matches the Active Algorithm's Scheduling Key

*For any* simulation tick and any active scheduling algorithm, the processes displayed in the ready queue SHALL be ordered by the algorithm's scheduling key: arrival order for FCFS, remaining burst time ascending for SJF, priority value ascending for Priority Scheduling, and insertion (FIFO) order for Round Robin. This invariant holds after every admission, preemption, and re-insertion event.

**Validates: Requirements 4.1, 4.4**

---

### Property 11: Running PID Is Never Simultaneously in the Ready Queue

*For any* simulation tick, if `runningPid` is non-null, then that PID SHALL NOT appear in the ready queue at the same tick; the running process and the waiting processes are always mutually exclusive sets.

**Validates: Requirements 4.3**

---

### Property 12: Metric Formulas Are Correct for Every Terminated Process

*For any* process that enters the Terminated state, the computed metrics SHALL satisfy all three formulas exactly:
- `WT = completionTime − arrivalTime − burstTime`
- `TAT = completionTime − arrivalTime`
- `RT = firstCpuTime − arrivalTime`

and these values SHALL be recorded within the same simulation tick as termination.

**Validates: Requirements 5.3, 8.1**

---

### Property 13: Blocked Processes Are Excluded From the Ready Queue

*For any* simulation tick, no process whose current state is 'Blocked' SHALL appear in the ready queue visualization.

**Validates: Requirements 5.4**

---

### Property 14: Event Log Entries Match Exact Templates for Every Event

*For any* simulation run, every entry appended to the Event Log SHALL match its prescribed template exactly (with the correct integer timestamp `T` and the correct PID(s)), covering all six event types: arrival, ready-queue entry, CPU start, CPU resume, context switch, and termination with metrics.

**Validates: Requirements 6.1, 6.2**

---

### Property 15: Export Button Is Enabled If and Only If the Log Is Non-Empty

*For any* event log state, the "Export Log" button SHALL be enabled (not disabled) if and only if `eventLog.length > 0`; when the log is empty the button SHALL be disabled and no download shall be triggered.

**Validates: Requirements 6.5**

---

### Property 16: Gantt Chart Continuously Covers the Full Simulation Timeline

*For any* completed simulation, the union of all Gantt segments (process and idle) SHALL form a contiguous, gap-free interval from time 0 to the final completion time; every integer time unit in that range belongs to exactly one segment.

**Validates: Requirements 7.1, 7.5, 10.1**

---

### Property 17: Process Color Is Consistent Across All Visualizations

*For any* process PID, the color assigned to that PID on initialization SHALL be identical in every context where it appears: Gantt chart segments, Ready Queue process cards, and the process state table row indicator. No two distinct PIDs in the same simulation shall share the same color.

**Validates: Requirements 7.3**

---

### Property 18: Gantt Chart Has a Complete Set of Integer Time Markers

*For any* simulation at clock value `T`, the Gantt chart's time axis SHALL display exactly `T + 1` markers, one at each integer position from 0 to `T` inclusive.

**Validates: Requirements 7.4**

---

### Property 19: Gantt Chart Is Scrollable If and Only If Duration Exceeds 60 Units

*For any* completed simulation, the Gantt chart container SHALL have horizontal scrolling enabled if and only if the simulation end time exceeds 60 time units; simulations of 60 units or fewer SHALL render without a scrollable container.

**Validates: Requirements 7.6, 7.7**

---

### Property 20: Aggregate Metrics Are Displayed If and Only If the Simulation Is Complete

*For any* simulation state, the aggregate metrics panel (Total WT, Avg WT, Total TAT, Avg TAT, Avg RT, CPU Utilization, Throughput) SHALL be visible if and only if `status === 'complete'`; during any non-complete status the panel SHALL be hidden or show a placeholder.

**Validates: Requirements 8.2**

---

### Property 21: Waiting Time Highlights Are Applied Exactly to the Correct Processes

*For any* completed simulation, the process(es) with the highest Waiting Time SHALL all receive the "highest WT" highlight style and no others, and the process(es) with the lowest Waiting Time SHALL all receive the "lowest WT" highlight style and no others (ties fully covered). During any in-progress simulation tick no WT highlight SHALL be applied to any process.

**Validates: Requirements 8.4, 8.5**

---

### Property 22: Comparison Mode Produces Results for All Four Algorithms

*For any* valid non-empty process set passed to comparison mode, the resulting `comparisonResults` SHALL contain entries for all four algorithm IDs: FCFS, SJF, RoundRobin, and Priority — each with valid, non-null aggregate metric values.

**Validates: Requirements 9.1, 9.2**

---

### Property 23: Comparison Best-Column Highlight Covers All Tied Minimums

*For any* set of comparison results, the algorithm column(s) highlighted for best Average Waiting Time SHALL be exactly those with the minimum `avgWaitingTime` value (all ties included), and the column(s) highlighted for best Average TAT SHALL be exactly those with the minimum `avgTurnaroundTime` value (all ties included).

**Validates: Requirements 9.4**

---

### Property 24: Idle CPU Representation Is Consistent Across All Outputs

*For any* simulation time unit `T` where the ready queue is empty and no process is running, the system SHALL simultaneously: mark the CPU as Idle in internal state, render a Gantt segment at time `T` with label 'Idle' and the reserved neutral color (distinct from all process colors), and append exactly one event log entry matching `[T=<T>] CPU is idle`.

**Validates: Requirements 10.1, 10.2, 10.3**

---

### Property 25: CPU Utilization Formula Is Correct

*For any* completed simulation, `computeMetrics().cpuUtilization` SHALL equal `(busyTicks / simulationEndTime) × 100`, where `busyTicks` is the count of time units assigned to a non-idle process in the Gantt chart, and `simulationEndTime` is the clock value at which the last process completes.

**Validates: Requirements 10.4**

---

### Property 26: Tick Computation Completes Within the Main-Thread Budget

*For any* process set with up to 20 processes, a single call to the scheduler engine's `tick()` function SHALL complete in less than 100 milliseconds of wall-clock time, ensuring the browser's main thread remains responsive during simulation execution.

**Validates: Requirements 11.5**
