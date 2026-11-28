import { describe, expect, it } from "vitest";
import {
  buildTrendSeries,
  calcTrendValue,
  contiguousRuns,
  definedPoints,
  emptyMonths,
  pointTooltip,
  seriesMax,
} from "../src/lib/trend";

const MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04"];
const LEADS = [100, 0, 200, 300];
const VISITS = [50, 0, 100, 150];
const SIGNS = [10, 0, 20, 30];

const SERIES = buildTrendSeries({ months: MONTHS, leads: LEADS, visits: VISITS, signs: SIGNS });

describe("趋势序列", () => {
  it("构造两条序列：线索到访、到访签约", () => {
    expect(SERIES).toHaveLength(2);
    expect(SERIES.map((item) => item.label)).toEqual(["线索 → 到访", "到访 → 签约"]);
  });

  it("分母为 0 的月份 value 为 null（无样本），不是 0 也不是 NaN", () => {
    const feb = SERIES[0].points[1];
    expect(feb.month).toBe("2026-02");
    expect(feb.value).toBeNull();
    expect(feb.denominator).toBe(0);
    expect(Number.isNaN(feb.value as unknown as number)).toBe(false);
  });

  it("calcTrendValue 对分母 0 返回 null，对正常输入保留一位小数", () => {
    expect(calcTrendValue(5, 0)).toBeNull();
    expect(calcTrendValue(50, 100)).toBe(50);
    expect(calcTrendValue(1, 3)).toBe(33.3);
  });

  it("断点把序列切成两段连续区间，不跨月连线", () => {
    const runs = contiguousRuns(SERIES[0].points);
    expect(runs).toHaveLength(2);
    expect(runs[0].map((point) => point.month)).toEqual(["2026-01"]);
    expect(runs[1].map((point) => point.month)).toEqual(["2026-03", "2026-04"]);
  });

  it("definedPoints 只保留有样本的月份", () => {
    expect(definedPoints(SERIES[0].points).map((point) => point.month)).toEqual([
      "2026-01",
      "2026-03",
      "2026-04",
    ]);
  });

  it("emptyMonths 汇总两条线的无样本月份且不重复", () => {
    expect(emptyMonths(SERIES)).toEqual(["2026-02"]);
  });

  it("seriesMax 忽略空值，取有样本点的最大值", () => {
    expect(seriesMax(SERIES)).toBe(50);
    expect(seriesMax([{ key: "x", label: "x", color: "#000", points: [] }])).toBe(0);
  });

  it("悬停提示对无样本月份写「无样本」而不是百分比", () => {
    expect(pointTooltip(SERIES[0], SERIES[0].points[0])).toBe("2026-01 线索 → 到访 50.0%");
    expect(pointTooltip(SERIES[0], SERIES[0].points[1])).toBe("2026-02 无样本");
  });

  it("连续有样本的月份只有一段，不产生多余断点", () => {
    const full = buildTrendSeries({
      months: ["2026-01", "2026-02"],
      leads: [10, 20],
      visits: [5, 10],
      signs: [1, 2],
    });
    expect(contiguousRuns(full[0].points)).toHaveLength(1);
    expect(emptyMonths(full)).toEqual([]);
  });
});
