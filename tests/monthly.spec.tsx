import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MonthlyRevenue } from "../src/components/MonthlyRevenue";
import { makeLinearScale } from "../src/lib/chartScale";
import { MONTHLY_TARGET_CENTS, MONTHS } from "../src/mocks/dashboard";

const H = 260 - 18 - 46;
const PAD_TOP = 18;

function renderChart(months = MONTHS, targetCents = MONTHLY_TARGET_CENTS) {
  render(<MonthlyRevenue months={months} targetCents={targetCents} />);
  const svg = screen.getByTestId("monthly-svg");
  const bars = months.map((item) => screen.getByTestId("monthly-bar-" + item.month));
  const line = screen.getByTestId("monthly-target-line");
  let maxMonth = 0;
  for (const item of months) if (item.amountCents > maxMonth) maxMonth = item.amountCents;
  const y = makeLinearScale(Math.max(maxMonth, targetCents), H, PAD_TOP);
  return { svg, bars, line, y, months };
}

const near = (a: number, b: number) => Math.abs(a - b) <= 0.5;

describe("月度柱状图与目标线", () => {
  it("12 根柱子，数量与月份数一致", () => {
    const { bars } = renderChart();
    expect(bars).toHaveLength(12);
  });

  it("每根柱子的顶边 y 等于把当月金额代入同一个 y 比例得到的值", () => {
    const { bars, y, months } = renderChart();
    months.forEach((item, index) => {
      const top = Number(bars[index].getAttribute("y"));
      expect(near(top, y(item.amountCents))).toBe(true);
    });
  });

  it("目标线两端 y 相等，且等于 y(目标金额)", () => {
    const { line, y } = renderChart();
    const y1 = Number(line.getAttribute("y1"));
    const y2 = Number(line.getAttribute("y2"));
    expect(y1).toBe(y2);
    expect(near(y1, y(MONTHLY_TARGET_CENTS))).toBe(true);
  });

  it("目标线只渲染一条，且与所有柱子同处一个 svg（最近公共祖先就是该 svg）", () => {
    const { svg, bars, line } = renderChart();
    expect(screen.getAllByTestId("monthly-target-line")).toHaveLength(1);
    for (const bar of bars) {
      expect(svg.contains(bar)).toBe(true);
    }
    expect(svg.contains(line)).toBe(true);
    expect(line.closest("svg")).toBe(svg);
    expect(bars[0].closest("svg")).toBe(svg);
  });

  it("目标值高于所有月金额时目标线仍在可视区内（y > 0）", () => {
    const { line, y } = renderChart(MONTHS, 99999999);
    expect(Number(line.getAttribute("y1"))).toBeGreaterThan(0);
    expect(y(99999999)).toBe(PAD_TOP);
  });

  it("柱子高度按同一比例从基线算起，0 金额月高度为 0", () => {
    const { bars, y, months } = renderChart();
    months.forEach((item, index) => {
      const height = Number(bars[index].getAttribute("height"));
      expect(near(height, y(0) - y(item.amountCents))).toBe(true);
    });
    const zeroIndex = months.findIndex((item) => item.amountCents === 0);
    expect(Number(bars[zeroIndex].getAttribute("height"))).toBe(0);
  });

  it("柱子上带有格式化后的金额文案，便于截图核对", () => {
    const { bars } = renderChart();
    expect(bars[11].getAttribute("data-amount-text")).toBe("120,000.00");
  });
});
