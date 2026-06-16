# Interactive CPU Scheduling Simulator (Job Processing Center)

A premium, interactive client-side web application designed to simulate and visualize operating system CPU scheduling algorithms in real-time. Built with **React, TypeScript, and Tailwind CSS**.

---

## Technical Stack & Dependencies

Unlike Python projects which use `requirements.txt` to manage dependencies, this project is built on the **Node.js (JavaScript/TypeScript) ecosystem**. 

Instead of `requirements.txt`, this project uses **`package.json`** to manage libraries and build tools. 

### How another user can run this on their system:

1. **Install Node.js**: Download and install Node.js (which automatically installs `npm`) from [nodejs.org](https://nodejs.org/).
2. **Clone the Repository**:
   ```bash
   git clone https://github.com/Muzammil8k/JobProcessingCenter.git
   cd JobProcessingCenter
   ```
3. **Install Dependencies**: Run the following command in the project root directory. This reads `package.json` and downloads all required packages into the `node_modules` folder:
   ```bash
   npm install
   ```
4. **Start the Development Server**: Start the local interactive simulator:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to the address shown in the terminal (usually `http://localhost:5173`).

---

## Project Features

* **4 Core CPU Scheduling Algorithms**:
  * **First Come First Serve (FCFS)**
  * **Shortest Job First (SJF)** (supports both *Preemptive* and *Non-Preemptive* modes)
  * **Priority Scheduling** (supports both *Preemptive* and *Non-Preemptive* modes)
  * **Round Robin (RR)** (with custom time quantum input)
* **Real-time OS State Transitions**: Visualizes process states using a dynamic state machine diagram representing the 5 operating system states: **New, Ready, Running, Blocked (I/O Wait), and Terminated**.
* **Vector Gantt Chart**: Automatically draws a high-precision, scrollable Gantt segment timeline with hover states to trace ticks.
* **Algorithm Comparison Mode**: Runs all four scheduling algorithms in parallel against the exact same process configuration. Displays a comparative metrics table (highlighting best-performing scheduling times) and a custom bar chart.
* **Granular Playback Controls**: Start, pause, resume, reset, speed multipliers (0.5x to 4.0x), step single-ticks forward, and **step backward** (rewinds simulation clock steps).
* **Terminal Event Log**: Scrollable terminal displaying tick-by-tick simulation operations, with a built-in text log exporter.

---

## Development & Build Commands

* **Run Dev Server**:
  ```bash
  npm run dev
  ```
* **Run Test Suite**: Run the 80 fast-check property-based and integration unit tests via Vitest:
  ```bash
  npm run test
  ```
* **Build for Production**: Compiles TypeScript and builds optimized production assets in the `dist/` directory:
  ```bash
  npm run build
  ```
* **Preview Production Build**: Runs the compiled production build locally:
  ```bash
  npm run preview
  ```
