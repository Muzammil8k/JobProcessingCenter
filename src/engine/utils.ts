/**
 * Compares two PIDs numerically (e.g. "P2" < "P10").
 */
export function comparePid(pidA: string, pidB: string): number {
  const numA = parseInt(pidA.replace(/[^\d]/g, ''), 10);
  const numB = parseInt(pidB.replace(/[^\d]/g, ''), 10);
  if (!isNaN(numA) && !isNaN(numB)) {
    return numA - numB;
  }
  return pidA.localeCompare(pidB, undefined, { numeric: true });
}
