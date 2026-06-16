export function fmtArrival(t: number, pid: string): string {
  return `[T=${t}] Process ${pid} arrived`;
}

export function fmtReadyQueue(t: number, pid: string): string {
  return `[T=${t}] Process ${pid} entered Ready Queue`;
}

export function fmtStarted(t: number, pid: string): string {
  return `[T=${t}] Process ${pid} started running`;
}

export function fmtResumed(t: number, pid: string): string {
  return `[T=${t}] Process ${pid} resumed running`;
}

export function fmtContextSwitch(t: number, pidOut: string, pidIn: string): string {
  return `[T=${t}] Context Switch: ${pidOut} paused, ${pidIn} running`;
}

export function fmtTerminated(t: number, pid: string, tat: number, wt: number): string {
  return `[T=${t}] Process ${pid} terminated (TAT=${tat}, WT=${wt})`;
}

export function fmtIdle(t: number): string {
  return `[T=${t}] CPU is idle`;
}
