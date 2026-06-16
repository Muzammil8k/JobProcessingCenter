export const PROCESS_PALETTE = [
  '#4F46E5', // Indigo
  '#0284C7', // Sky
  '#0D9488', // Teal
  '#16A34A', // Green
  '#CA8A04', // Yellow
  '#EA580C', // Orange
  '#DC2626', // Red
  '#DB2777', // Pink
  '#C026D3', // Fuchsia
  '#9333EA', // Purple
  '#2563EB', // Blue
  '#0891B2', // Cyan
  '#059669', // Emerald
  '#65A30D', // Lime
  '#D97706', // Amber
  '#E11D48', // Rose
  '#475569', // Slate
  '#4B5563', // Gray
  '#57534E', // Stone
  '#7C3AED', // Violet
];

export const IDLE_COLOR = '#D1D5DB';

/**
 * Assigns a deterministic color to each PID in the provided list.
 */
export function assignColors(pids: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  pids.forEach((pid, index) => {
    result[pid] = PROCESS_PALETTE[index % PROCESS_PALETTE.length];
  });
  return result;
}
