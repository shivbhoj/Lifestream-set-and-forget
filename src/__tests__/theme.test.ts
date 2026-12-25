import { COLORS } from '../utils/theme';

function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  const value = parseInt(cleaned, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const sRGB = channel / 255;
    return sRGB <= 0.04045 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('COLORS WCAG 2.2 AA contrast', () => {
  test('defines expected accessible token values while preserving decorative border', () => {
    expect(COLORS.danger).toBe('#B91C1C');
    expect(COLORS.warning).toBe('#B45309');
    expect(COLORS.success).toBe('#15803D');
    expect(COLORS.textMuted).toBe('#4B5563');
    expect(COLORS.borderStrong).toBe('#6B7280');
    expect(COLORS.border).toBe('#E5E7EB');
  });

  test('all 10 audited text color pairs meet WCAG 2.2 SC 1.4.3 (>= 4.5:1)', () => {
    const textPairs: Array<{ name: string; fg: string; bg: string }> = [
      { name: 'danger on dangerLight', fg: COLORS.danger, bg: COLORS.dangerLight },
      { name: 'danger on background', fg: COLORS.danger, bg: COLORS.background },
      { name: 'danger with surface', fg: COLORS.danger, bg: COLORS.surface },
      { name: 'warning on dangerLight', fg: COLORS.warning, bg: COLORS.dangerLight },
      { name: 'warning on warningLight', fg: COLORS.warning, bg: COLORS.warningLight },
      { name: 'warning on surface', fg: COLORS.warning, bg: COLORS.surface },
      { name: 'surface on success', fg: COLORS.surface, bg: COLORS.success },
      { name: 'success on successLight', fg: COLORS.success, bg: COLORS.successLight },
      { name: 'textMuted on border', fg: COLORS.textMuted, bg: COLORS.border },
      { name: 'textMuted on dangerLight', fg: COLORS.textMuted, bg: COLORS.dangerLight },
      { name: 'textMuted on primaryLight', fg: COLORS.textMuted, bg: COLORS.primaryLight },
    ];

    for (const pair of textPairs) {
      expect(contrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('interactive control boundaries and splash spinner meet WCAG 2.2 SC 1.4.11 (>= 3.0:1)', () => {
    // Interactive borders on surface and background
    expect(contrastRatio(COLORS.borderStrong, COLORS.surface)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(COLORS.borderStrong, COLORS.background)).toBeGreaterThanOrEqual(3.0);
    // Splash screen ActivityIndicator (surface on primary)
    expect(contrastRatio(COLORS.surface, COLORS.primary)).toBeGreaterThanOrEqual(3.0);
  });
});
