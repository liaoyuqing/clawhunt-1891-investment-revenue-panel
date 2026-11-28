import { formatOneDecimal } from "./chartScale";

/**
 * 转化率月度趋势：两条序列共用同一组月份（近 12 个月）。
 * 某个分母为 0 的月份记为 null —— 该月无样本，折线在此断开，不连线也不外推。
 */

export interface TrendPoint {
  month: string;
  /** 百分比数值；该月无样本时为 null。 */
  value: number | null;
  /** 分子（用于日志与提示，可为 0）。 */
  numerator: number;
  /** 分母；为 0 表示该月无样本。 */
  denominator: number;
}

export interface TrendSeries {
  key: string;
  label: string;
  color: string;
  points: TrendPoint[];
}

/** 单点转化率：分母为 0 或非有限数 → null（无样本），否则保留一位小数。 */
export function calcTrendValue(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) return null;
  if (denominator <= 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

/** 由三条整数序列（线索 / 到访 / 签约）构造两条趋势序列。 */
export function buildTrendSeries(input: {
  months: readonly string[];
  leads: readonly number[];
  visits: readonly number[];
  signs: readonly number[];
}): TrendSeries[] {
  const pointOf = (month: string, numerator: number, denominator: number): TrendPoint => ({
    month,
    value: calcTrendValue(numerator, denominator),
    numerator,
    denominator,
  });
  const leadToVisit = input.months.map((month, index) =>
    pointOf(month, input.visits[index] ?? 0, input.leads[index] ?? 0),
  );
  const visitToSign = input.months.map((month, index) =>
    pointOf(month, input.signs[index] ?? 0, input.visits[index] ?? 0),
  );
  return [
    { key: "leadToVisit", label: "线索 → 到访", color: "#0052d9", points: leadToVisit },
    { key: "visitToSign", label: "到访 → 签约", color: "#e37318", points: visitToSign },
  ];
}

/** 把一条序列按 null 断点切成若干连续段；每段内部才连线。 */
export function contiguousRuns(points: readonly TrendPoint[]): TrendPoint[][] {
  const runs: TrendPoint[][] = [];
  let current: TrendPoint[] = [];
  for (const point of points) {
    if (point.value === null) {
      if (current.length > 0) runs.push(current);
      current = [];
      continue;
    }
    current.push(point);
  }
  if (current.length > 0) runs.push(current);
  return runs;
}

/** 有样本的点。 */
export function definedPoints(points: readonly TrendPoint[]): TrendPoint[] {
  return points.filter((point) => point.value !== null);
}

/** 无样本的月份列表，用于图例旁的说明与断点标记。 */
export function emptyMonths(series: readonly TrendSeries[]): string[] {
  const months = new Set<string>();
  for (const item of series) {
    for (const point of item.points) {
      if (point.value === null) months.add(point.month);
    }
  }
  return [...months].sort();
}

/** 两条序列里有样本点的最大值，用于统一 y 轴；全为空时退回 0。 */
export function seriesMax(series: readonly TrendSeries[]): number {
  let max = 0;
  for (const item of series) {
    for (const point of item.points) {
      if (point.value !== null && point.value > max) max = point.value;
    }
  }
  return max;
}

/** 悬停提示文案：形如「2026-03 转化率 67.2%」。 */
export function pointTooltip(series: TrendSeries, point: TrendPoint): string {
  if (point.value === null) return point.month + " 无样本";
  return point.month + " " + series.label + " " + formatOneDecimal(point.value) + "%";
}
