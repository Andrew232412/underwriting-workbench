export interface SeriesPoint {
  readonly label: string;
  readonly value: number;
}

export interface PlotPoint extends SeriesPoint {
  readonly x: number;
  readonly y: number;
}

export interface PlotOptions {
  readonly width: number;
  readonly height: number;
  /** Inner padding so the stroke and end caps aren't clipped. */
  readonly padding?: number;
}

/**
 * Maps a series to SVG coordinates: x spreads points evenly, y scales the value range to the
 * height (SVG y grows downwards, so higher values get smaller y). A flat series sits in the middle.
 */
export function plotPoints(series: readonly SeriesPoint[], options: PlotOptions): PlotPoint[] {
  const { width, height, padding = 4 } = options;
  if (series.length === 0) return [];
  const values = series.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  const stepX = series.length > 1 ? innerWidth / (series.length - 1) : 0;

  return series.map((point, i) => ({
    ...point,
    x: round(padding + i * stepX),
    y: round(
      max === min ? height / 2 : padding + (1 - (point.value - min) / (max - min)) * innerHeight,
    ),
  }));
}

/** "M x y L x y …" for a polyline path. */
export function linePath(points: readonly PlotPoint[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
