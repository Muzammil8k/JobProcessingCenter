# Implementation Plan: Job Processing Center

## Overview

Implementation plan for the Job Processing Center CPU scheduling simulator. Tasks are organized bottom-up: engine types and pure logic first, then state management, then UI components, then integration and accessibility. Each task references the requirements and design sections it satisfies. All property-based tests use `fast-check` with a minimum of 100 iterations and are tagged with the property number from the design document.

## Notes

- Property-based tests are labeled with `// Feature: job-processing-center, Property N: <text>` comments and a `**Validates: Requirements X.Y**` annotation.
- UI component tasks (21–34) may be implemented in parallel once the store (task 18) and hook (task 20) are complete.
- Integration tests (38–40) require all UI components and the store to be complete.
- Tasks 41–43 are manual/build verification steps that unblock after all automated tests pass.

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2", "3"] },
    { "wave": 3, "tasks": ["4", "6"] },
    { "wave": 4, "tasks": ["5", "7", "8", "9", "10"] },
    { "wave": 5, "tasks": ["11", "12"] },
    { "wave": 6, "tasks": ["13", "14", "15", "16"] },
    { "wave": 7, "tasks": ["17", "18"] },
    { "wave": 8, "tasks": ["19", "20"] },
    { "wave": 9, "tasks": ["21", "22", "23", "24", "25", "26", "27", "29", "30", "31", "32", "33"] },
    { "wave": 10, "tasks": ["28", "34"] },
    { "wave": 11, "tasks": ["35", "36", "37"] },
    { "wave": 12, "tasks": ["38", "39", "40"] },
    { "wave": 13, "tasks": ["41", "42"] },
    { "wave": 14, "tasks": ["43"] }
  ]
}
```


## Tasks

### Phase 1 — Project Scaffolding

- [ ] 1. Initialize the project with Vite + React + TypeScript
  - Run `npm create vite@latest . -- --template react-ts` in the project root
  - Install dependencies: `react`, `react-dom`, `zustand`, `tailwindcss`, `postcss`, `autoprefixer`, `fast-check`, `vitest`, `@vitest/ui`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `axe-core`, `@axe-core/react`
  - Configure Tailwind CSS (`tailwind.config.ts`, `postcss.config.ts`, import in `src/index.css`)
  - Configure Vitest in `vite.config.ts` (environment: jsdom, globals: true, setupFiles pointing to a test-setup file)
  - Create `src/test-setup.ts` that imports `@testing-library/jest-dom`
  - Create the folder skeleton: `src/engine/`, `src/engine/algorithms/`, `src/engine/__tests__/`, `src/engine/__tests__/properties/`, `src/store/`, `src/components/`, `src/hooks/`
  - Confirm `npm run dev`, `npm run build`, and `npm run test` all succeed with zero errors
  - **Requirements**: all (foundational)


### Phase 2 — Engine: Types and Core Data Structures

- [ ] 2. Define all shared TypeScript types in `src/engine/types.ts`
  - Declare `ProcessState`, `AlgorithmId`, `SchedulingMode` union types exactly as specified in the design
  - Declare `ProcessDefinition`, `ProcessSnapshot`, `GanttSegment`, `EventLogEntry`, `SimulationTick`, `AggregateMetrics`, `AlgorithmConfig` interfaces
  - Declare the `SchedulerEngine` interface with `init()`, `tick()`, `isComplete()`, and `computeMetrics()` methods
  - Declare the `ValidationResult` interface (`valid`, `fieldErrors`, `globalErrors`)
  - Export all types from an `src/engine/index.ts` barrel file
  - **Requirements**: 1, 2, 3, 5, 7, 8, 10

- [ ] 3. Implement the deterministic color palette in `src/engine/colors.ts`
  - Define `PROCESS_PALETTE`: an array of exactly 20 visually distinct hex color strings
  - Define `IDLE_COLOR = '#D1D5DB'`
  - Export `assignColors(pids: string[]): Record<string, string>` mapping each PID to `PROCESS_PALETTE[index % 20]`
  - Ensure no two entries in `PROCESS_PALETTE` are the same color, and `IDLE_COLOR` is not in the palette
  - Write unit tests in `src/engine/__tests__/colors.test.ts`:
    - `assignColors` maps every PID to a unique color for lists of 1–20 PIDs
    - Idle color is never produced by `assignColors`
  - **Requirements**: 7.3


### Phase 3 — Engine: Validation

- [ ] 4. Implement input validation in `src/engine/validation.ts`
  - Export `validateProcessDefinitions(processes: ProcessDefinition[], config: AlgorithmConfig): ValidationResult`
  - Check process count is between 1 and 20 inclusive; reject 0 or >20 with a `globalErrors` entry
  - For each process: validate `arrivalTime` is a non-negative integer; validate `burstTime` is a positive integer (>=1); populate `fieldErrors` keyed by `"<pid>.arrivalTime"` / `"<pid>.burstTime"` for invalid values
  - When `algorithmId === 'Priority'`: validate `priority` is a positive integer (>=1)
  - When `algorithmId === 'RoundRobin'`: validate `timeQuantum` is a positive integer (>=1)
  - Write unit tests in `src/engine/__tests__/validation.test.ts` covering all boundary cases
  - **Requirements**: 1.1, 1.3, 1.4, 1.5, 1.6

- [ ] 5. Write property-based tests for validation in `src/engine/__tests__/properties/validation.property.test.ts`
  - **Property 1** — Process count: for any array length outside [1, 20] the validator rejects it; for any length in [1, 20] with otherwise valid fields it accepts it
    - `// Feature: job-processing-center, Property 1: Input Validation Rejects Out-of-Range Process Counts`
    - **Validates: Requirements 1.1, 1.6**
  - **Property 3** — Field validation: for any `arrivalTime` < 0 or non-integer the validator rejects it; for any `burstTime` < 1 or non-integer the validator rejects it; valid values always pass
    - `// Feature: job-processing-center, Property 3: Process Field Validation Covers All Invalid Inputs`
    - **Validates: Requirements 1.3, 1.6**
  - Use `fast-check` with at least 100 runs per property
  - **Requirements**: 1.1, 1.3, 1.6


### Phase 4 — Engine: Algorithm Implementations

- [ ] 6. Implement the `SchedulerAlgorithm` base interface in `src/engine/algorithms/base.ts`
  - Declare `SchedulerAlgorithm` interface with `selectNext(readyQueue: ProcessSnapshot[], running: ProcessSnapshot | null, clock: number): string | null`
  - **Requirements**: 2.1

- [ ] 7. Implement FCFS algorithm in `src/engine/algorithms/fcfs.ts`
  - `FCFSAlgorithm` class implementing `SchedulerAlgorithm`
  - `selectNext`: return PID of first process ordered by `arrivalTime` ascending, tie-break by PID order
  - Non-preemptive: if a process is currently running, return its PID unchanged
  - Write unit tests in `src/engine/__tests__/fcfs.test.ts`:
    - Correct queue ordering by arrival time
    - No preemption when a process is running
    - Returns null when ready queue is empty
  - **Requirements**: 2.1, 2.3

- [ ] 8. Implement SJF algorithm in `src/engine/algorithms/sjf.ts`
  - `SJFAlgorithm` class implementing `SchedulerAlgorithm`, accepts `mode: SchedulingMode` in constructor
  - Non-preemptive: pick smallest `burstTime`, tie-break by `arrivalTime` then PID; do not preempt running process
  - Preemptive (SRTF): pick smallest `remainingBurst` across ready queue and running process; preempt if shorter job available
  - Write unit tests covering both modes, preemption trigger, and tie-breaking
  - **Requirements**: 2.1, 2.2

- [ ] 9. Implement Round Robin algorithm in `src/engine/algorithms/roundRobin.ts`
  - `RoundRobinAlgorithm` class implementing `SchedulerAlgorithm`, accepts `timeQuantum: number` in constructor
  - Maintain an internal circular queue (insertion order); expose `resetQueue()` for engine re-init
  - Track `quantumUsed` for the currently running process; when it reaches `timeQuantum`, move process to tail
  - `selectNext`: return head of circular queue; newly arrived processes appended at tail
  - Write unit tests covering quantum expiry, re-insertion at tail, and completion mid-quantum
  - **Requirements**: 2.1, 2.4, 1.5

- [ ] 10. Implement Priority Scheduling algorithm in `src/engine/algorithms/priority.ts`
  - `PriorityAlgorithm` class implementing `SchedulerAlgorithm`, accepts `mode: SchedulingMode` in constructor
  - Non-preemptive: pick smallest `priority` value (lower number = higher priority), tie-break by `arrivalTime` then PID; no preemption
  - Preemptive: can displace running process if a newly arrived process has a strictly lower priority number
  - Write unit tests covering both modes, tie-breaking, and preemption on new arrival
  - **Requirements**: 2.1, 2.2, 1.4


### Phase 5 — Engine: Core Tick Loop and Metrics

- [ ] 11. Implement the `SchedulerEngine` class in `src/engine/schedulerEngine.ts`
  - `init(processes, config)`: assign colors, build initial `ProcessSnapshot[]` (all state = 'New'), reset clock to 0, instantiate the correct algorithm module, clear Gantt segments and event log
  - `tick()`: execute the shared tick loop — advance clock, admit arrivals, call `algorithm.selectNext()`, handle context switches, decrement `remainingBurst`, terminate completed processes (compute WT/TAT/RT), handle idle, extend Gantt segments, return deep-cloned `SimulationTick` snapshot
  - `isComplete()`: returns true when all processes are in state 'Terminated'
  - `computeMetrics()`: calculate all seven aggregate metrics; throw if `isComplete()` is false
  - Write unit tests in `src/engine/__tests__/schedulerEngine.test.ts`:
    - Full FCFS run with 3 known processes — verify final Gantt, metrics, and event log
    - Full SJF non-preemptive run with tie-breaking scenario
    - Full Round Robin run verifying quantum expiry and re-insertion
    - Full Priority non-preemptive run
    - Idle CPU: gap between arrivals produces an 'Idle' Gantt segment and log entry
    - Metric formulas: WT, TAT, RT correct for a known completion scenario
  - **Requirements**: 2.1–2.5, 3.1–3.8, 4.1–4.5, 5.3, 6.1–6.2, 7.1–7.7, 8.1–8.2, 10.1–10.4

- [ ] 12. Implement Event Log formatting utilities in `src/engine/eventLog.ts`
  - Export pure functions producing each log entry string:
    - `fmtArrival(t, pid)` → `[T=<t>] Process <pid> arrived`
    - `fmtReadyQueue(t, pid)` → `[T=<t>] Process <pid> entered Ready Queue`
    - `fmtStarted(t, pid)` → `[T=<t>] Process <pid> started running`
    - `fmtResumed(t, pid)` → `[T=<t>] Process <pid> resumed running`
    - `fmtContextSwitch(t, pidOut, pidIn)` → `[T=<t>] Context Switch: <pidOut> paused, <pidIn> running`
    - `fmtTerminated(t, pid, tat, wt)` → `[T=<t>] Process <pid> terminated (TAT=<tat>, WT=<wt>)`
    - `fmtIdle(t)` → `[T=<t>] CPU is idle`
  - Write unit tests in `src/engine/__tests__/eventLog.test.ts` verifying exact string output for each formatter
  - **Requirements**: 6.1, 6.2, 10.3


### Phase 6 — Engine: Property-Based Tests

- [ ] 13. Write engine property-based tests — scheduling invariants (Part 1) in `src/engine/__tests__/properties/scheduling.property.test.ts`
  - **Property 10** — Ready queue ordering matches the active algorithm's scheduling key at every tick
    - `// Feature: job-processing-center, Property 10: Ready Queue Order Matches the Active Algorithm's Scheduling Key`
    - **Validates: Requirements 4.1, 4.4**
  - **Property 11** — Running PID never appears simultaneously in the ready queue
    - `// Feature: job-processing-center, Property 11: Running PID Is Never Simultaneously in the Ready Queue`
    - **Validates: Requirements 4.3**
  - **Property 12** — WT/TAT/RT formulas are correct for every terminated process
    - `// Feature: job-processing-center, Property 12: Metric Formulas Are Correct for Every Terminated Process`
    - **Validates: Requirements 5.3, 8.1**
  - Minimum 100 iterations per property; use `fast-check` arbitraries for process sets (1–20 processes, valid fields)
  - **Requirements**: 4.1, 4.3, 4.4, 5.3, 8.1

- [ ] 14. Write engine property-based tests — Gantt invariants in `src/engine/__tests__/properties/gantt.property.test.ts`
  - **Property 16** — Gantt segments form a contiguous gap-free interval from 0 to final completion time for any completed simulation
    - `// Feature: job-processing-center, Property 16: Gantt Chart Continuously Covers the Full Simulation Timeline`
    - **Validates: Requirements 7.1, 7.5, 10.1**
  - **Property 17** — Each PID's color is identical across all contexts; no two PIDs share a color
    - `// Feature: job-processing-center, Property 17: Process Color Is Consistent Across All Visualizations`
    - **Validates: Requirements 7.3**
  - **Property 24** — For any idle tick: CPU marked Idle, Gantt has 'Idle' segment with neutral color, exactly one idle log entry appended
    - `// Feature: job-processing-center, Property 24: Idle CPU Representation Is Consistent Across All Outputs`
    - **Validates: Requirements 10.1, 10.2, 10.3**
  - **Property 25** — `cpuUtilization === (busyTicks / simulationEndTime) * 100` for any completed simulation
    - `// Feature: job-processing-center, Property 25: CPU Utilization Formula Is Correct`
    - **Validates: Requirements 10.4**
  - **Requirements**: 7.1, 7.3, 7.5, 10.1–10.4

- [ ] 15. Write engine property-based tests — performance and control in `src/engine/__tests__/properties/performance.property.test.ts`
  - **Property 26** — A single `tick()` call with up to 20 processes completes in < 100 ms wall-clock time
    - `// Feature: job-processing-center, Property 26: Tick Computation Completes Within the Main-Thread Budget`
    - **Validates: Requirements 11.5**
  - **Property 9** — For any multiplier `m` in [0.5, 4], `Math.round(1000 / m)` equals the correct tick delay
    - `// Feature: job-processing-center, Property 9: Speed Multiplier Inversely Scales the Tick Delay`
    - **Validates: Requirements 3.8**
  - **Property 14** — Every log entry in any simulation run matches its prescribed template exactly
    - `// Feature: job-processing-center, Property 14: Event Log Entries Match Exact Templates for Every Event`
    - **Validates: Requirements 6.1, 6.2**
  - **Requirements**: 3.8, 6.1, 6.2, 11.5


### Phase 7 — Engine: Comparison Runner

- [ ] 16. Implement the comparison runner in `src/engine/comparisonRunner.ts`
  - Export `runComparison(processes: ProcessDefinition[], defaultQuantum?: number): Record<AlgorithmId, AggregateMetrics>`
  - For each of the four algorithms (FCFS, SJF Non-Preemptive, RoundRobin with `defaultQuantum=2`, Priority Non-Preemptive): instantiate a fresh `SchedulerEngine`, call `init()`, run `tick()` synchronously to completion, call `computeMetrics()`
  - Return a record mapping each `AlgorithmId` to its `AggregateMetrics`
  - Write unit tests in `src/engine/__tests__/comparisonRunner.test.ts`:
    - All four algorithm IDs present in the result for a valid process set
    - Results are deterministic (same input produces same output across two calls)
  - **Requirements**: 9.1, 9.2

- [ ] 17. Write property-based tests for comparison mode in `src/engine/__tests__/properties/comparison.property.test.ts`
  - **Property 22** — All four algorithms produce valid non-null metrics for any valid non-empty process set
    - `// Feature: job-processing-center, Property 22: Comparison Mode Produces Results for All Four Algorithms`
    - **Validates: Requirements 9.1, 9.2**
  - **Property 23** — The column(s) highlighted for best Avg WT are exactly those with the minimum `avgWaitingTime` (all ties included); same for Avg TAT
    - `// Feature: job-processing-center, Property 23: Comparison Best-Column Highlight Covers All Tied Minimums`
    - **Validates: Requirements 9.4**
  - **Requirements**: 9.1, 9.2, 9.4


### Phase 8 — State Management (Zustand Store)

- [ ] 18. Implement the Zustand simulation store in `src/store/simulationStore.ts`
  - Define `SimulationStore` interface matching the design exactly
  - `addProcess`: auto-assign next available PID (P1…P20); enforce 20-process cap
  - `removeProcess`: remove by PID; remaining PIDs are NOT renumbered
  - `updateProcess`: update fields of an existing process by PID
  - `loadExample`: populate with at least 3 sample processes with valid AT, BT, and priority values
  - `setAlgorithmConfig`: update config AND reset simulation state (clock=0, all states 'New', Gantt empty, metrics cleared) without touching `processDefinitions`
  - `startSimulation`: validate inputs first; no-op guard if status is already 'running'
  - `pauseSimulation`: set status to 'paused', preserve all engine state
  - `resumeSimulation`: verify state is intact; if not, set error indicator and stay paused
  - `stepSimulation`: only advance if status is 'paused'; otherwise set error indicator
  - `resetSimulation`: stop, reset to full initial state (clock=0, Gantt empty, queue empty, all 'New', Pause/Resume/Step disabled)
  - `setSpeed`: update speed multiplier
  - `toggleComparisonMode`, `clearEventLog`, `exportEventLog` (blob download as `event-log-<ISO-timestamp>.txt`; no-op if log is empty)
  - Write unit tests in `src/store/__tests__/simulationStore.test.ts`:
    - PID uniqueness after add/remove sequences
    - `setAlgorithmConfig` resets simulation state but preserves process definitions
    - `startSimulation` is a no-op when status is 'running'
    - `stepSimulation` is a no-op (sets error) when not paused
    - `resetSimulation` produces clean state with all expected fields at initial values
    - `clearEventLog` empties the log
  - **Requirements**: 1.2, 1.7, 1.8, 1.9, 2.5, 3.1–3.8, 6.4, 6.5

- [ ] 19. Write property-based tests for the store in `src/store/__tests__/properties/store.property.test.ts`
  - **Property 2** — All PIDs in the process table are mutually distinct after any sequence of add/remove operations
    - `// Feature: job-processing-center, Property 2: PID Uniqueness After Any Sequence of Additions and Removals`
    - **Validates: Requirements 1.2**
  - **Property 4** — Changing algorithm resets clock=0, empty queue, all states 'New', empty Gantt, no metrics; process definitions unchanged
    - `// Feature: job-processing-center, Property 4: Algorithm Change Resets Simulation State Without Losing Process Definitions`
    - **Validates: Requirements 2.5**
  - **Property 5** — Calling `startSimulation()` on a running simulation leaves clock, snapshots, queue, and log unchanged
    - `// Feature: job-processing-center, Property 5: Starting a Running Simulation Is a No-Op`
    - **Validates: Requirements 3.3**
  - **Property 6** — `pauseSimulation()` halts advancement while preserving clock, queue, remaining bursts, states, and log entries
    - `// Feature: job-processing-center, Property 6: Pause Preserves All Simulation State`
    - **Validates: Requirements 3.4, 3.5**
  - **Property 7** — For any paused simulation at clock T, `stepSimulation()` produces clock T+1
    - `// Feature: job-processing-center, Property 7: Step Advances the Clock by Exactly One`
    - **Validates: Requirements 3.6**
  - **Property 8** — `resetSimulation()` from any status produces clock=0, empty Gantt, empty queue, all states 'New'
    - `// Feature: job-processing-center, Property 8: Reset Produces a Fully Clean Initial State`
    - **Validates: Requirements 3.7**
  - **Property 15** — Export button is enabled iff `eventLog.length > 0`
    - `// Feature: job-processing-center, Property 15: Export Button Is Enabled If and Only If the Log Is Non-Empty`
    - **Validates: Requirements 6.5**
  - **Requirements**: 1.2, 2.5, 3.3–3.7, 6.5


### Phase 9 — Simulation Clock Hook

- [ ] 20. Implement `useSimulationClock` custom hook in `src/hooks/useSimulationClock.ts`
  - Accept `speedMultiplier: number` and `onTick: () => void` callback
  - Compute `delayMs = Math.round(1000 / speedMultiplier)` and drive `setInterval` accordingly
  - Clear and restart the interval whenever `speedMultiplier` changes
  - Expose `start()`, `pause()`, and `stop()` controls managing the interval lifecycle
  - Write unit tests in `src/hooks/__tests__/useSimulationClock.test.ts`:
    - Correct delay computed for 0.5x, 1x, 2x, 4x
    - Tick callback invoked on interval fire
    - Interval cleared on pause/stop
  - **Requirements**: 3.2, 3.4, 3.8


### Phase 10 — UI Components: Input Panel

- [ ] 21. Build `<ProcessTable>` component in `src/components/ProcessTable.tsx`
  - Editable HTML table with columns: PID (read-only), Arrival Time, Burst Time, Priority (shown only for Priority algorithm), Remove button per row
  - Each `<input type="number">` has a visible `<label>` or `aria-label`; bound to store via `updateProcess`
  - Inline validation error rendered adjacent to each invalid field with `role="alert"`
  - Remove button calls `store.removeProcess(pid)`; all inputs and buttons disabled when simulation status is not 'idle'
  - "Add Process" button: calls `store.addProcess`; disabled when count is 20 or status is not 'idle'
  - "Load Example" button: calls `store.loadExample`; disabled when status is not 'idle'
  - **Requirements**: 1.1–1.9, 11.3, 11.4

- [ ] 22. Build `<QuantumInput>` component in `src/components/QuantumInput.tsx`
  - Labeled number input for Time Quantum, rendered only when `algorithmId === 'RoundRobin'`
  - Shows inline validation error when value is missing or invalid; disabled when status is not 'idle'
  - **Requirements**: 1.5, 1.6, 11.3

- [ ] 23. Build `<AlgorithmSelector>` component in `src/components/AlgorithmSelector.tsx`
  - `<select>` for the four algorithms: FCFS, SJF, Round Robin, Priority Scheduling
  - SJF or Priority selected: render Preemptive/Non-Preemptive toggle defaulting to Non-Preemptive; if not visible within 2 s, disable Start and show error message
  - FCFS or Round Robin selected: no mode toggle rendered
  - On change: call `store.setAlgorithmConfig` (triggers state reset per Requirement 2.5)
  - **Requirements**: 2.1–2.5, 11.3, 11.4


### Phase 11 — UI Components: Simulation Controls

- [ ] 24. Build `<SimulationControlBar>` component in `src/components/SimulationControlBar.tsx`
  - Buttons: Start, Pause, Resume, Step, Reset
  - Speed control: `<select>` with values 0.5x, 1x, 1.5x, 2x, 3x, 4x; bound to `store.setSpeed`
  - Enable/disable logic: Start enabled when 'idle'; Pause when 'running'; Resume and Step when 'paused'; Pause/Resume/Step disabled in 'idle' or 'complete' state
  - Show `<ErrorBanner role="alert">` when Step is attempted while not paused, or Resume fails state-integrity check
  - All controls keyboard-navigable (Tab/Enter/Space)
  - **Requirements**: 3.1–3.8, 11.4


### Phase 12 — UI Components: Simulation Visualizations

- [ ] 25. Build `<ReadyQueuePanel>` component in `src/components/ReadyQueuePanel.tsx`
  - Ordered visual array of process cards from `currentTick.readyQueue`; each card shows PID, remaining Burst Time, Process State; background = assigned process color
  - Separate "Running" indicator box when `currentTick.runningPid` is non-null, showing PID and remaining burst time
  - Clears all cards and removes Running indicator on Reset
  - **Requirements**: 4.1–4.6

- [ ] 26. Build `<ProcessStateTable>` component in `src/components/ProcessStateTable.tsx`
  - Columns: PID, Arrival Time, Burst Time, Priority (conditional), State, and post-termination: WT, TAT, RT
  - State cell: colored badge (New=grey, Ready=blue, Running=green, Blocked=orange, Terminated=red); each color visually distinct; text label always present alongside color
  - After simulation complete: apply "highest WT" highlight class to rows with max WT (all ties); apply "lowest WT" highlight class to rows with min WT (all ties); no highlights during in-progress simulation
  - **Requirements**: 5.1–5.4, 8.1, 8.3–8.5

- [ ] 27. Build `<GanttChartPanel>` component in `src/components/GanttChartPanel.tsx`
  - SVG chart inside a `<div>` wrapper; each segment is a `<rect fill={color}>` with width = `(endTime - startTime) * PIXELS_PER_UNIT` (default 40 px)
  - Segment label: `<text>` centered in rect, hidden when width < 20 px; label = PID or "Idle"
  - Time axis: `<line>` + `<text>` at every integer unit from 0 to current clock
  - Auto-scroll to right edge on each render during active simulation
  - Wrapper has `overflow-x: auto` when simulation end time > 60; `overflow: visible` otherwise
  - Consecutive same-PID segments merged into one rect before rendering
  - **Requirements**: 7.1–7.7, 10.2

- [ ] 28. Write property-based UI tests for Gantt and metric highlights in `src/components/__tests__/properties/ganttUI.property.test.ts`
  - **Property 18** — For any clock value T, the Gantt chart has exactly T+1 time-axis markers (0 through T)
    - `// Feature: job-processing-center, Property 18: Gantt Chart Has a Complete Set of Integer Time Markers`
    - **Validates: Requirements 7.4**
  - **Property 19** — Gantt container has horizontal scroll iff simulation end time > 60
    - `// Feature: job-processing-center, Property 19: Gantt Chart Is Scrollable If and Only If Duration Exceeds 60 Units`
    - **Validates: Requirements 7.6, 7.7**
  - **Property 20** — Aggregate metrics panel is visible iff status === 'complete'
    - `// Feature: job-processing-center, Property 20: Aggregate Metrics Are Displayed If and Only If the Simulation Is Complete`
    - **Validates: Requirements 8.2**
  - **Property 21** — Highest-WT highlight applied to exactly the correct processes; lowest-WT highlight to exactly the correct processes; no highlights during in-progress simulation
    - `// Feature: job-processing-center, Property 21: Waiting Time Highlights Are Applied Exactly to the Correct Processes`
    - **Validates: Requirements 8.4, 8.5**
  - Use `@testing-library/react` and `fast-check`; render components with controlled store state
  - **Requirements**: 7.4, 7.6, 7.7, 8.2, 8.4, 8.5


### Phase 13 — UI Components: Event Log, Metrics, and Comparison

- [ ] 29. Build `<EventLogPanel>` component in `src/components/EventLogPanel.tsx`
  - Scrollable `<div>` listing all `EventLogEntry` items in chronological order with a visible entry count
  - Auto-scroll: `useEffect` sets `element.scrollTop = element.scrollHeight` whenever entry count changes
  - "Clear Log" button: calls `store.clearEventLog`
  - "Export Log" button: calls `store.exportEventLog`; `disabled` attribute when log is empty
  - **Requirements**: 6.3–6.5

- [ ] 30. Build `<MetricsPanel>` component in `src/components/MetricsPanel.tsx`
  - Renders seven aggregate metrics (Total WT, Avg WT, Total TAT, Avg TAT, Avg RT, CPU Utilization %, Throughput) only when `status === 'complete'`
  - Renders a placeholder message when status is not 'complete'
  - **Requirements**: 8.2, 8.3

- [ ] 31. Build `<ComparisonPanel>` component in `src/components/ComparisonPanel.tsx`
  - Rendered only when `comparisonMode === true`
  - 5-column table: metric name + one column per algorithm; rows: Avg WT, Avg TAT, CPU Utilization, Throughput
  - Column(s) with lowest Avg WT highlighted with `ring-2 ring-green-500`; column(s) with lowest Avg TAT with a different highlight; all ties covered
  - Grouped SVG bar chart: two series (Avg WT, Avg TAT) per algorithm group
  - "Disable Comparison" toggle to exit comparison mode
  - Shows tooltip/message when no processes are defined
  - **Requirements**: 9.1–9.4


### Phase 14 — UI Components: Layout and App Shell

- [ ] 32. Build `<Header>` component in `src/components/Header.tsx`
  - Renders the app title, `<AlgorithmSelector>`, and the Compare Algorithms toggle button
  - **Requirements**: 2.1, 9.1

- [ ] 33. Build `<ErrorBanner>` component in `src/components/ErrorBanner.tsx`
  - Dismissible banner with `role="alert"` and `aria-live="assertive"`; accepts `message: string` and `onDismiss: () => void`
  - Used by `<SimulationControlBar>` and `<AlgorithmSelector>` for error conditions
  - **Requirements**: 2.2, 3.5, 3.6, 11.3

- [ ] 34. Compose the full application layout in `src/App.tsx`
  - Assemble the component tree per the design: `<Header>`, `<ProcessInputPanel>` (wraps `<ProcessTable>` + `<QuantumInput>`), `<SimulationControlBar>`, `<SimulationView>` (wraps `<ReadyQueuePanel>` + `<ProcessStateTable>` + `<GanttChartPanel>`), `<EventLogPanel>`, `<MetricsPanel>`, `<ComparisonPanel>`
  - Wire the Zustand store to all components via selectors
  - `<ComparisonPanel>` rendered only when `comparisonMode === true`; `<QuantumInput>` rendered only when `algorithmId === 'RoundRobin'`
  - **Requirements**: all


### Phase 15 — Responsive Layout and Accessibility

- [ ] 35. Implement responsive Tailwind CSS layout
  - No horizontal scrollbar on the page body at 768 px, 1024 px, 1280 px, and 1920 px viewport widths
  - Use Tailwind responsive prefixes (`sm:`, `md:`, `lg:`, `xl:`) to stack panels vertically on narrow viewports; switch to side-by-side on wider viewports
  - All interactive controls and data tables visible and functional at every supported width
  - Gantt chart uses `overflow-x: auto` on its inner wrapper only, never on the page body
  - **Requirements**: 11.1

- [ ] 36. Audit and enforce color contrast and accessible labels
  - All normal-sized text achieves >= 4.5:1 contrast ratio against its background (WCAG 2.1 AA)
  - All large text (>= 18 pt or >= 14 pt bold) achieves >= 3:1 contrast ratio
  - Every `<input>` has a visible `<label for="...">` or `aria-label` attribute
  - State color badges are distinguished by both color AND a text label
  - **Requirements**: 11.2, 11.3

- [ ] 37. Implement and verify full keyboard navigation
  - All interactive controls reachable via Tab / Shift+Tab in logical focus order
  - Buttons and selects activated by Enter and Space
  - No keyboard traps; add `tabIndex` and ARIA roles where required for custom controls
  - **Requirements**: 11.4


### Phase 16 — Integration Tests

- [ ] 38. Write full simulation integration tests in `src/__tests__/integration/simulation.integration.test.ts`
  - Full FCFS run through the store: `init → start → advance all ticks to completion → verify aggregate metrics, Gantt coverage, and event log entry count`
  - Full Round Robin run: verify quantum expiry events appear in the log and Gantt
  - Idle CPU scenario: process with `arrivalTime > 0` produces an 'Idle' segment and log entry at time 0
  - Pause → Step → Resume state transition: clock increments correctly and state attributes are preserved
  - Reset from mid-run: all fields return to initial values
  - **Requirements**: 3.1–3.8, 6.1–6.2, 7.1, 10.1–10.3

- [ ] 39. Write comparison mode integration tests in `src/__tests__/integration/comparison.integration.test.ts`
  - Comparison on a known 3-process set: all four algorithm result entries exist with valid non-NaN metrics
  - FCFS result is deterministic across two runs with the same input
  - Best-column highlight logic selects the correct algorithm(s) for a scenario with a known winner
  - **Requirements**: 9.1–9.4

- [ ] 40. Write accessibility integration tests in `src/__tests__/integration/accessibility.integration.test.ts`
  - Run `axe-core` on the rendered `<App>` in its idle state; assert zero critical and serious violations
  - Keyboard navigation: use `@testing-library/user-event` to Tab through all controls and verify each receives focus in order
  - **Requirements**: 11.2–11.4


### Phase 17 — Final Polish and Verification

- [ ] 41. End-to-end manual verification pass
  - Verify all 11 requirements and their acceptance criteria against the running application
  - Check responsive layout at exactly 768 px, 1024 px, 1280 px, 1920 px using browser DevTools device mode
  - Run a screen reader walkthrough (NVDA or VoiceOver) for: adding processes, selecting an algorithm, starting/pausing the simulation, reading the event log
  - Verify Gantt Chart scrolling behavior at exactly 60 and 61 time units
  - Verify "Load Example" populates >= 3 valid processes
  - Verify "Export Log" produces a correctly named `.txt` file when log is non-empty; button is disabled when log is empty

- [ ] 42. Run full test suite and fix all failures
  - Run `npm run test` and confirm all unit, property-based, and integration tests pass with zero failures
  - Ensure coverage includes all engine modules, store actions, and key UI components
  - Fix any remaining failures; do not skip or suppress tests

- [ ] 43. Production build verification
  - Run `npm run build` and confirm zero TypeScript errors and zero Vite build errors
  - Serve the built output with `npm run preview` and perform a final smoke-test of key user flows:
    1. Add 5 processes, select SJF Preemptive, Start — observe Gantt and Ready Queue updating live
    2. Pause mid-run, Step twice, Resume, Reset — verify state transitions
    3. Enter Comparison Mode — verify all four algorithm columns populate with metrics
    4. Export Log — confirm browser download of `.txt` file
  - **Requirements**: all
