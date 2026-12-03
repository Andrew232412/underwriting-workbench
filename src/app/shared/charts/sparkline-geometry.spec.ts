import { linePath, plotPoints } from './sparkline-geometry';

describe('sparkline geometry', () => {
  const series = [
    { label: 'Jan', value: 50 },
    { label: 'Feb', value: 100 },
    { label: 'Now', value: 75 },
  ];

  it('spreads points evenly and puts higher values higher up', () => {
    const points = plotPoints(series, { width: 100, height: 50, padding: 0 });

    expect(points.map((p) => p.x)).toEqual([0, 50, 100]);
    expect(points.map((p) => p.y)).toEqual([50, 0, 25]);
  });

  it('keeps a flat series in the middle and handles a single point', () => {
    const flat = plotPoints(
      [
        { label: 'a', value: 5 },
        { label: 'b', value: 5 },
      ],
      { width: 10, height: 10 },
    );
    expect(flat.map((p) => p.y)).toEqual([5, 5]);
    expect(
      plotPoints([{ label: 'a', value: 1 }], { width: 10, height: 10, padding: 0 })[0]?.x,
    ).toBe(0);
    expect(plotPoints([], { width: 10, height: 10 })).toEqual([]);
  });

  it('builds an SVG path', () => {
    const points = plotPoints(series, { width: 100, height: 50, padding: 0 });
    expect(linePath(points)).toBe('M0 50 L50 0 L100 25');
  });
});
