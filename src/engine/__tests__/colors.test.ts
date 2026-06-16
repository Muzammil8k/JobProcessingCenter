import { describe, it, expect } from 'vitest';
import { assignColors, PROCESS_PALETTE, IDLE_COLOR } from '../colors';

describe('colors utility', () => {
  it('should assign unique colors to a list of up to 20 PIDs', () => {
    const pids = Array.from({ length: 20 }, (_, i) => `P${i + 1}`);
    const colorMap = assignColors(pids);

    const assignedColors = Object.values(colorMap);
    // All assigned colors should be in the palette
    assignedColors.forEach(color => {
      expect(PROCESS_PALETTE).toContain(color);
    });

    // For 20 PIDs, all colors must be unique since we have 20 colors in the palette
    const uniqueColors = new Set(assignedColors);
    expect(uniqueColors.size).toBe(20);
  });

  it('should wrap around the palette if there are more than 20 PIDs', () => {
    const pids = Array.from({ length: 25 }, (_, i) => `P${i + 1}`);
    const colorMap = assignColors(pids);

    expect(colorMap['P1']).toBe(PROCESS_PALETTE[0]);
    expect(colorMap['P21']).toBe(PROCESS_PALETTE[0]);
  });

  it('should never assign the idle color to a process', () => {
    const pids = Array.from({ length: 50 }, (_, i) => `P${i + 1}`);
    const colorMap = assignColors(pids);

    const assignedColors = Object.values(colorMap);
    expect(assignedColors).not.toContain(IDLE_COLOR);
  });

  it('should contain 20 unique colors in PROCESS_PALETTE and not contain IDLE_COLOR', () => {
    expect(PROCESS_PALETTE.length).toBe(20);
    const uniquePaletteColors = new Set(PROCESS_PALETTE);
    expect(uniquePaletteColors.size).toBe(20);
    expect(PROCESS_PALETTE).not.toContain(IDLE_COLOR);
  });
});
