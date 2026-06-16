# Requirements Document

## Introduction

The Job Processing Center is a web-based CPU scheduling simulator built as an Operating Systems class project. It allows users to define a set of processes with configurable parameters, select a CPU scheduling algorithm, and observe the scheduling simulation through a live Ready Queue, a Gantt Chart, an Event Log, per-process statistics, and aggregate performance metrics. The system is intended for educational use to help students visualize and understand how different scheduling strategies affect process execution and system performance.

---

## Glossary

- **Scheduler**: The component of the system that applies the selected scheduling algorithm to order and execute processes.
- **Process**: A user-defined unit of work characterized by an arrival time, burst time, optional priority, and a generated Process ID (PID).
- **Ready Queue**: The ordered list of processes that have arrived and are waiting for CPU time.
- **Gantt Chart**: A horizontal bar chart showing which process occupied the CPU during each time unit of the simulation.
- **Event Log**: A chronological, scrollable text record of system events emitted during simulation.
- **Burst Time**: The total CPU time a process requires to complete execution.
- **Arrival Time**: The time unit at which a process enters the system and becomes eligible for the Ready Queue.
- **Priority**: An integer value assigned to a process used by the Priority Scheduling algorithm; lower numeric value indicates higher priority.
- **Time Quantum**: The fixed time slice allotted to each process in Round Robin scheduling before a context switch occurs.
- **Waiting Time (WT)**: The total time a process spends in the Ready Queue before completing execution.
- **Turnaround Time (TAT)**: The elapsed time from a process's arrival until it completes execution. TAT = Completion Time − Arrival Time.
- **Response Time (RT)**: The elapsed time from a process's arrival until it first receives CPU time.
- **CPU Utilization**: The percentage of total simulation time during which the CPU is actively executing a process.
- **Throughput**: The number of processes completed per unit of simulation time.
- **Context Switch**: The act of pausing one process and resuming another.
- **Preemptive Mode**: A scheduling mode in which a running process can be interrupted and moved back to the Ready Queue.
- **Non-Preemptive Mode**: A scheduling mode in which a running process runs to completion (or until it blocks) without interruption.
- **Process State**: One of: New, Ready, Running, or Terminated.
- **Simulation Speed**: A user-controlled multiplier that adjusts the rate at which the simulation advances through time units.

---

## Requirements

### Requirement 1: Process Input

**User Story:** As a student, I want to define a set of processes with configurable parameters, so that I can simulate realistic scheduling scenarios.

#### Acceptance Criteria

1. THE Scheduler SHALL accept between 1 and 20 processes per simulation run.
2. WHEN a user adds a process, THE Scheduler SHALL assign it a unique PID (e.g., P1, P2, …) automatically.
3. THE Scheduler SHALL require each process to have an Arrival Time (non-negative integer ≥ 0) and a Burst Time (positive integer ≥ 1); non-integer or negative values SHALL be treated as invalid.
4. WHERE Priority Scheduling is selected, THE Scheduler SHALL require a Priority value (positive integer ≥ 1) for each process; WHEN a different algorithm is selected, THE Scheduler SHALL neither require nor display the Priority input column.
5. WHERE Round Robin is selected, THE Scheduler SHALL require a Time Quantum (positive integer ≥ 1) to be set before simulation starts.
6. IF a user attempts to start the simulation with a missing or invalid Arrival Time, Burst Time, Priority (when Priority Scheduling is selected), or Time Quantum (when Round Robin is selected), THEN THE Scheduler SHALL display an inline validation error adjacent to the invalid field and prevent the simulation from starting.
7. WHILE the simulation has not yet started, THE Scheduler SHALL allow users to edit any field of any existing process in the process table.
8. WHILE the simulation has not yet started, THE Scheduler SHALL allow users to remove any process from the process table.
9. THE Scheduler SHALL provide a "Load Example" action that populates the process table with a minimum of 3 sample processes, each containing valid Arrival Time, Burst Time, and (where applicable) Priority values.

---

### Requirement 2: Scheduling Algorithm Selection

**User Story:** As a student, I want to select from multiple CPU scheduling algorithms, so that I can compare how each algorithm handles the same set of processes.

#### Acceptance Criteria

1. THE Scheduler SHALL support the following algorithms, each available for selection and simulation: FCFS (First Come First Serve), SJF (Shortest Job First), Round Robin, and Priority Scheduling.
2. WHEN the user selects SJF or Priority Scheduling, THE Scheduler SHALL present a Preemptive/Non-Preemptive toggle defaulting to Non-Preemptive within 2 seconds; IF the toggle is not visible within 2 seconds, THEN THE Scheduler SHALL disable the Start control and display an error message until the toggle renders successfully.
3. WHEN the user selects FCFS, THE Scheduler SHALL operate in Non-Preemptive Mode only and SHALL NOT present a mode toggle.
4. WHEN the user selects Round Robin, THE Scheduler SHALL operate in Preemptive Mode only and SHALL NOT present a mode toggle.
5. WHEN the user changes the selected algorithm, THE Scheduler SHALL reset the simulation clock, the Ready Queue order, all process states, all computed metrics, all Gantt Chart segments, and all timeline visualizations to their initial values, without clearing the process input table.

---

### Requirement 3: Simulation Execution and Control

**User Story:** As a student, I want to start, pause, resume, step through, and reset the simulation, so that I can observe scheduling behavior at my own pace.

#### Acceptance Criteria

1. THE Scheduler SHALL provide Start, Pause/Resume, Step (advance one time unit), and Reset controls.
2. WHEN the user clicks Start and no simulation is currently running, THE Scheduler SHALL begin advancing the simulation clock and emitting events.
3. IF the user clicks Start while a simulation is already running, THEN THE Scheduler SHALL ignore the action and not restart or duplicate the simulation.
4. WHEN the user clicks Pause, THE Scheduler SHALL halt simulation advancement while preserving the current clock value, queue positions, remaining burst times, process states, and all Event Log entries.
5. WHEN the user clicks Resume after a Pause and all paused state attributes (clock value, queue order, remaining burst times, process states, and Event Log entries) are intact, THE Scheduler SHALL resume the simulation; IF any of those attributes cannot be verified as intact, THEN THE Scheduler SHALL display an error indicator and keep the simulation paused.
6. WHEN the user clicks Step while paused, THE Scheduler SHALL advance the simulation by exactly one time unit and update all visualizations; IF the simulation is not in a paused state, THE Scheduler SHALL display an error indicator instead of advancing.
7. WHEN the user clicks Reset, THE Scheduler SHALL stop the simulation, clear the Gantt Chart, clear the Ready Queue display, reset all process state indicators to "New", reset the clock display to 0, and disable the Pause, Resume, and Step controls.
8. THE Scheduler SHALL provide a Simulation Speed control offering settings from 0.5× to 4× in observable increments, where 1× corresponds to a 1000 ms delay between time unit advances and each multiplier value inversely scales that delay (e.g., 2× = 500 ms, 0.5× = 2000 ms).

---

### Requirement 4: Live Ready Queue Visualization

**User Story:** As a student, I want to see a live Ready Queue that updates in real time, so that I can understand which processes are waiting for the CPU at each moment.

#### Acceptance Criteria

1. WHILE the simulation is running, THE Scheduler SHALL display the Ready Queue as an ordered visual array of process cards, ordered by the scheduling key of the active algorithm (e.g., arrival order for FCFS, remaining burst time for SJF, priority value for Priority Scheduling, and insertion order for Round Robin).
2. WHEN a process's Arrival Time is reached, THE Scheduler SHALL add the process card to the Ready Queue visualization and append an Event Log entry of the form `[T=<time_unit>] Process <PID> entered Ready Queue`.
3. WHEN a process is selected by the algorithm for CPU execution, THE Scheduler SHALL remove the process card from the Ready Queue visualization and render a separate "Running" indicator displaying the PID and remaining Burst Time of the executing process.
4. WHEN a preempted process is returned to the Ready Queue, THE Scheduler SHALL re-insert its process card into the Ready Queue visualization at the position determined by the scheduling key of the active algorithm.
5. THE Scheduler SHALL display each process card in the Ready Queue with at minimum: PID, remaining Burst Time, and current Process State.
6. WHEN the user clicks Reset, THE Scheduler SHALL clear all process cards from the Ready Queue visualization and remove the "Running" indicator.

---

### Requirement 5: Process State Diagram

**User Story:** As a student, I want to see the current state of each process, so that I can track how processes transition through the OS lifecycle.

#### Acceptance Criteria

1. WHILE the simulation is running, THE Scheduler SHALL display each process's current Process State (New, Ready, Running, Blocked, or Terminated) in the process table.
2. WHEN a process transitions between states, THE Scheduler SHALL update the process's state cell using the following color coding: New (grey), Ready (blue), Running (green), Blocked (orange), Terminated (red); each state SHALL be visually distinguishable by color alone (no two states may share the same color).
3. WHEN a process enters the Terminated state, THE Scheduler SHALL within the same simulation tick record the process's Completion Time and compute: Waiting Time (WT = Completion Time − Arrival Time − Burst Time), Turnaround Time (TAT = Completion Time − Arrival Time), and Response Time (RT = First CPU Start Time − Arrival Time).
4. WHEN a process enters the Blocked state (if applicable), THE Scheduler SHALL display it in the process table with the Blocked color and exclude it from the Ready Queue visualization until it re-enters the Ready state.

---

### Requirement 6: Event Log

**User Story:** As a student, I want a real-time event log, so that I can read a chronological narrative of every scheduling decision made during the simulation.

#### Acceptance Criteria

1. WHILE the simulation is running, THE Scheduler SHALL append a timestamped entry to the Event Log for each of the following events, using the specified templates:
   - Process arrival: `[T=<t>] Process <PID> arrived`
   - Ready Queue entry: `[T=<t>] Process <PID> entered Ready Queue`
   - CPU assignment (start): `[T=<t>] Process <PID> started running`
   - CPU assignment (resume): `[T=<t>] Process <PID> resumed running`
   - Context switch: `[T=<t>] Context Switch: <PID_outgoing> paused, <PID_incoming> running`
   - Process termination: `[T=<t>] Process <PID> terminated (TAT=<tat>, WT=<wt>)`
2. THE Scheduler SHALL format each Event Log entry exactly as specified in criterion 1, where `<t>` is the current integer simulation time unit.
3. WHILE the simulation is running, THE Scheduler SHALL auto-scroll the Event Log so that the latest entry is visible without any user interaction.
4. WHEN the user clicks "Clear Log", THE Scheduler SHALL remove all entries from the Event Log so that the log is empty and displays an entry count of 0.
5. WHEN the user clicks "Export Log" and the Event Log is not empty, THE Scheduler SHALL trigger a browser download of the full Event Log as a plain-text `.txt` file named `event-log-<timestamp>.txt`; IF the Event Log is empty, THEN THE Scheduler SHALL disable the "Export Log" button.

---

### Requirement 7: Gantt Chart Visualization

**User Story:** As a student, I want a Gantt Chart that shows the CPU execution timeline, so that I can visually understand the order and duration of process execution.

#### Acceptance Criteria

1. THE Scheduler SHALL render a Gantt Chart that displays each process's CPU execution intervals as labeled horizontal segments on a time axis, where each segment is labeled with the process's PID.
2. WHEN the simulation advances by one time unit, THE Scheduler SHALL extend the Gantt Chart to include the new segment within 500 ms of that tick.
3. THE Scheduler SHALL assign a distinct color to each process such that no two processes share the same color, and each process uses the same color consistently across the Gantt Chart, Ready Queue cards, and process state table.
4. THE Scheduler SHALL display a time unit marker at every integer time unit from 0 to the current simulation time on the Gantt Chart's time axis.
5. WHEN the simulation completes, THE Scheduler SHALL display the complete Gantt Chart spanning from time 0 to the final process completion time.
6. IF the simulation run exceeds 60 time units, THEN THE Scheduler SHALL render the Gantt Chart in a horizontally scrollable container.
7. IF the simulation run is 60 time units or fewer, THEN THE Scheduler SHALL render the Gantt Chart without a scrollable container.

---

### Requirement 8: Performance Metrics

**User Story:** As a student, I want to see calculated performance metrics for each process and the overall simulation, so that I can evaluate the efficiency of the selected algorithm.

#### Acceptance Criteria

1. WHEN a process enters the Terminated state, THE Scheduler SHALL calculate and display in the process table: Waiting Time (WT = Completion Time − Arrival Time − Burst Time), Turnaround Time (TAT = Completion Time − Arrival Time), and Response Time (RT = First CPU Start Time − Arrival Time).
2. WHEN the simulation completes (all processes are Terminated), THE Scheduler SHALL calculate and display the following aggregate metrics: Total Waiting Time, Average Waiting Time, Total Turnaround Time, Average Turnaround Time, Average Response Time, CPU Utilization (%), and Throughput (processes per time unit); IF the simulation has not yet completed, THEN THE Scheduler SHALL not display aggregate metrics.
3. THE Scheduler SHALL display per-process metrics in the process table alongside each process's PID, Arrival Time, Burst Time, and Priority (where applicable).
4. WHEN the simulation is complete, THE Scheduler SHALL apply one visually distinct highlight style to the process(es) with the highest Waiting Time and a different visually distinct highlight style to the process(es) with the lowest Waiting Time; IF multiple processes share the same highest or lowest Waiting Time, THE Scheduler SHALL apply the corresponding highlight to all tied processes.
5. WHILE the simulation is still running, THE Scheduler SHALL not apply the highest or lowest Waiting Time highlights.

---

### Requirement 9: Algorithm Comparison Mode

**User Story:** As a student, I want to run the same set of processes through multiple algorithms simultaneously and compare the results side by side, so that I can understand the trade-offs between scheduling strategies.

#### Acceptance Criteria

1. THE Scheduler SHALL provide a "Compare Algorithms" mode that accepts a single process set and runs it through all four supported algorithms: FCFS, SJF (Non-Preemptive), Round Robin, and Priority Scheduling (Non-Preemptive).
2. WHILE Comparison Mode is active, THE Scheduler SHALL display a side-by-side table showing the following aggregate metrics for each algorithm: Average Waiting Time, Average TAT, CPU Utilization, and Throughput.
3. WHILE Comparison Mode is active, THE Scheduler SHALL display a bar chart with one group of bars per algorithm, comparing Average Waiting Time and Average Turnaround Time across all four algorithms.
4. WHILE Comparison Mode is active, THE Scheduler SHALL apply a visually distinct indicator (e.g., bold border or background highlight) to the algorithm column with the lowest Average Waiting Time and to the algorithm column with the lowest Average Turnaround Time; IF two or more algorithms tie for the lowest value in either metric, THE Scheduler SHALL apply the indicator to all tied columns.

---

### Requirement 10: Idle CPU Handling

**User Story:** As a student, I want the simulation to correctly handle gaps when no process is in the Ready Queue, so that I can observe realistic CPU idle behavior.

#### Acceptance Criteria

1. WHEN no process is present in the Ready Queue at a given time unit, THE Scheduler SHALL mark the CPU as Idle for that time unit.
2. WHEN the CPU is Idle, THE Scheduler SHALL represent the idle period in the Gantt Chart as a segment with a visually distinct fill color (different from all process colors) and labeled "Idle".
3. WHEN the CPU is Idle, THE Scheduler SHALL append an entry to the Event Log of the form `[T=<t>] CPU is idle` identifying the idle time unit.
4. THE Scheduler SHALL compute CPU Utilization as: (total time units the CPU executed a process ÷ simulation end time) × 100%, where simulation end time is the time unit at which the last process completes, and idle time units contribute 0 to the numerator.

---

### Requirement 11: Responsive and Accessible UI

**User Story:** As a student, I want the web app to be usable on different screen sizes and to meet basic accessibility standards, so that I can use it on a laptop, tablet, or desktop.

#### Acceptance Criteria

1. THE Scheduler SHALL render all content within the viewport (no horizontal scrollbar on the page body) at viewport widths from 768px to 1920px, with all interactive controls and data tables visible and functional at each width.
2. THE Scheduler SHALL provide a color contrast ratio of at least 4.5:1 for all normal-sized text and at least 3:1 for large text (≥18pt or ≥14pt bold), as measured against their backgrounds, conforming to WCAG 2.1 Level AA.
3. THE Scheduler SHALL associate every form input with a visible `<label>` element (or `aria-label` attribute) so that screen readers announce the field's purpose when the input receives focus.
4. THE Scheduler SHALL support keyboard navigation for all interactive controls (process table inputs, algorithm selector, simulation controls, speed control, and comparison toggle) using Tab, Shift+Tab, Enter, and Space keys without requiring mouse interaction.
5. WHEN the simulation is running, THE Scheduler SHALL ensure no single synchronous operation on the browser's main thread takes longer than 100 ms, so that the page remains responsive to user input during simulation.
