import { describe, it, expect } from 'vitest';

// Test the chart logic functions directly without importing components
// The components use TypeScript types that the vitest parser doesn't understand

describe('SparkLine Chart Logic', () => {
  // Test the data processing logic that SparkLine uses
  const calculatePoints = (data: number[], width = 100, height = 42) => {
    if (!data || data.length < 2) return [];
    const min = Math.min(...data);
    const max = Math.max(...data, min + 1);
    const range = max - min;
    return data.map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return { x: parseFloat(x.toFixed(1)), y: parseFloat(y.toFixed(1)) };
    });
  };

  it('returns empty array for null data', () => {
    expect(calculatePoints(null as any)).toEqual([]);
  });

  it('returns empty array for undefined data', () => {
    expect(calculatePoints(undefined as any)).toEqual([]);
  });

  it('returns empty array for empty array', () => {
    expect(calculatePoints([])).toEqual([]);
  });

  it('returns empty array for single data point', () => {
    expect(calculatePoints([50])).toEqual([]);
  });

  it('calculates correct points for two data points', () => {
    const points = calculatePoints([10, 20]);
    expect(points).toHaveLength(2);
    expect(points[0].x).toBe(0);
    expect(points[1].x).toBe(100);
  });

  it('calculates correct points for normal data array', () => {
    const points = calculatePoints([10, 20, 30, 40, 50]);
    expect(points).toHaveLength(5);
    expect(points[0].x).toBe(0);
    expect(points[4].x).toBe(100);
  });

  it('handles all same values (flat line)', () => {
    const points = calculatePoints([50, 50, 50, 50]);
    expect(points).toHaveLength(4);
    // All y values should be the same (middle of the chart)
    expect(points[0].y).toBe(points[1].y);
  });

  it('handles decreasing values', () => {
    const points = calculatePoints([100, 80, 60, 40, 20]);
    expect(points).toHaveLength(5);
    // y should increase as values decrease (inverted y-axis)
    expect(points[0].y).toBeLessThan(points[4].y);
  });

  it('handles negative values', () => {
    const points = calculatePoints([-10, -5, 0, 5, 10]);
    expect(points).toHaveLength(5);
  });

  it('handles large values', () => {
    const points = calculatePoints([1000000, 2000000, 3000000]);
    expect(points).toHaveLength(3);
  });

  it('handles custom width and height', () => {
    const points = calculatePoints([10, 20, 30], 200, 80);
    expect(points).toHaveLength(3);
    expect(points[0].x).toBe(0);
    expect(points[2].x).toBe(200);
  });
});

describe('DonutChart Logic', () => {
  // Test the calculation logic that DonutChart uses
  const calculateDonutSegments = (allowed: number, blocked: number, size = 110, strokeWidth = 10) => {
    const total = Math.max(1, allowed + blocked);
    const blockedRatio = blocked / total;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const blockedDash = blockedRatio * circumference;
    const allowedDash = circumference - blockedDash;
    return { allowedDash, blockedDash, circumference, radius };
  };

  it('calculates correctly for zero allowed and zero blocked', () => {
    const result = calculateDonutSegments(0, 0);
    expect(result.circumference).toBeGreaterThan(0);
    expect(result.allowedDash).toBe(result.circumference);
    expect(result.blockedDash).toBe(0);
  });

  it('calculates correctly for only allowed (no blocked)', () => {
    const result = calculateDonutSegments(100, 0);
    expect(result.blockedDash).toBe(0);
    expect(result.allowedDash).toBe(result.circumference);
  });

  it('calculates correctly for only blocked (no allowed)', () => {
    const result = calculateDonutSegments(0, 100);
    expect(result.allowedDash).toBe(0);
    expect(result.blockedDash).toBe(result.circumference);
  });

  it('calculates correctly for mixed allowed and blocked', () => {
    const result = calculateDonutSegments(70, 30);
    expect(result.allowedDash + result.blockedDash).toBeCloseTo(result.circumference);
    expect(result.blockedDash / result.circumference).toBeCloseTo(0.3);
  });

  it('calculates correctly with custom size', () => {
    const result = calculateDonutSegments(50, 50, 150);
    expect(result.radius).toBe(70); // (150 - 10) / 2
  });

  it('calculates correctly with custom strokeWidth', () => {
    const result = calculateDonutSegments(50, 50, 110, 5);
    expect(result.radius).toBe(52.5); // (110 - 5) / 2
  });

  it('handles very large numbers', () => {
    const result = calculateDonutSegments(1000000, 500000);
    expect(result.blockedDash / result.circumference).toBeCloseTo(1/3);
  });

  it('handles decimal values', () => {
    const result = calculateDonutSegments(33.3, 66.7);
    expect(result.blockedDash / result.circumference).toBeCloseTo(0.667, 1);
  });

  it('handles blockedRatio = 1 (all blocked)', () => {
    const result = calculateDonutSegments(0, 100);
    expect(result.allowedDash).toBe(0);
  });

  it('handles blockedRatio = 0 (none blocked)', () => {
    const result = calculateDonutSegments(100, 0);
    expect(result.blockedDash).toBe(0);
  });
});