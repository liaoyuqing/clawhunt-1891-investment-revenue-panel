import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiCards, computeCompletion } from "../src/components/KpiCards";
import { KPI } from "../src/mocks/dashboard";

describe("季度目标完成度", () => {
  it("0% 时进度条宽度为 0，且不带超量标识", () => {
    const view = computeCompletion(0, 100000);
    expect(view.percent).toBe(0);
    expect(view.barWidthPct).toBe(0);
    expect(view.over).toBe(false);
    expect(view.text).toBe("0.0%");
  });

  it("56.3% 时进度条按真实比例展开", () => {
    const view = computeCompletion(56300, 100000);
    expect(view.percent).toBe(56.3);
    expect(view.barWidthPct).toBe(56.3);
    expect(view.over).toBe(false);
    expect(view.text).toBe("56.3%");
  });

  it("100% 时恰好满格但不算超量", () => {
    const view = computeCompletion(100000, 100000);
    expect(view.percent).toBe(100);
    expect(view.barWidthPct).toBe(100);
    expect(view.over).toBe(false);
    expect(view.text).toBe("100.0%");
  });

  it("112.4% 时进度条封顶 100 但文案仍显示真实百分比", () => {
    const view = computeCompletion(112400, 100000);
    expect(view.percent).toBe(112.4);
    expect(view.barWidthPct).toBe(100);
    expect(view.over).toBe(true);
    expect(view.text).toBe("112.4%");
  });

  it("目标为 0 时不给百分比，避免除零", () => {
    const view = computeCompletion(1234, 0);
    expect(view.percent).toBe(0);
    expect(view.barWidthPct).toBe(0);
    expect(view.text).toBe("—");
    expect(view.over).toBe(false);
  });
});

describe("KpiCards", () => {
  it("渲染四张卡，签约额按千分位两位小数展示", () => {
    render(<KpiCards data={KPI} />);
    expect(screen.getByTestId("kpi-cards").getAttribute("data-kpi-count")).toBe("4");
    expect(screen.getByTestId("kpi-signed-amount-value")).toHaveTextContent("1,234,567.89");
    expect(screen.getByTestId("kpi-signed-amount").getAttribute("data-amount-cents")).toBe("123456789");
  });

  it("签约数与平均签约周期按原值与一位小数展示", () => {
    render(<KpiCards data={KPI} />);
    expect(screen.getByTestId("kpi-signed-count")).toHaveTextContent("38");
    expect(screen.getByTestId("kpi-avg-cycle")).toHaveTextContent("26.4");
  });

  it("完成度卡的面积宽度与超量标识都来自 computeCompletion", () => {
    render(<KpiCards data={KPI} />);
    const card = screen.getByTestId("kpi-completion");
    const expected = computeCompletion(KPI.signedAmountCents, KPI.quarterTargetCents);
    expect(card.getAttribute("data-over")).toBe("true");
    expect(card.getAttribute("data-bar-width")).toBe(String(expected.barWidthPct));
    expect(screen.getByTestId("completion-text")).toHaveTextContent(expected.text);
    expect(screen.getByTestId("completion-over-tag")).toBeInTheDocument();
  });
});
