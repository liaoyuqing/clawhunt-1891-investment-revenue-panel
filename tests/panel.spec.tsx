import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { InvestmentPanel } from "../src/pages/InvestmentPanel";
import { FUNNEL_COUNTS, KPI, MONTHS, PANEL_ROUTE } from "../src/mocks/dashboard";
import { FUNNEL_KEYS } from "../src/lib/funnel";

function renderPanel() {
  return render(
    <MemoryRouter initialEntries={[PANEL_ROUTE]}>
      <Routes>
        <Route path={PANEL_ROUTE} element={<InvestmentPanel />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("招商与营收面板骨架", () => {
  it("四个区块都渲染：指标卡、漏斗、月度柱线、趋势", () => {
    renderPanel();
    expect(screen.getByTestId("investment-panel")).toBeInTheDocument();
    expect(screen.getByTestId("kpi-cards")).toBeInTheDocument();
    expect(screen.getByTestId("card-funnel")).toBeInTheDocument();
    expect(screen.getByTestId("card-monthly")).toBeInTheDocument();
    expect(screen.getByTestId("card-trend")).toBeInTheDocument();
  });

  it("面板路由与数据口径写在根节点上", () => {
    renderPanel();
    const panel = screen.getByTestId("investment-panel");
    expect(panel.getAttribute("data-route")).toBe("/dashboard/investment");
    expect(panel.getAttribute("data-period")).toContain("2026 年度第二季度");
  });

  it("漏斗渲染六段，顺序与 FUNNEL_KEYS 一致", () => {
    renderPanel();
    expect(screen.getByTestId("funnel-bars").getAttribute("data-stage-count")).toBe("6");
    const stages = FUNNEL_KEYS.map((key) => screen.getByTestId("funnel-row-" + key).getAttribute("data-stage"));
    expect(stages).toEqual([...FUNNEL_KEYS]);
  });

  it("页面里出现的金额字符串全部是千分位两位小数（至少 3 处）", () => {
    const { container } = renderPanel();
    const text = container.textContent ?? "";
    const matches = text.match(/\d{1,3}(,\d{3})*\.\d{2}/g) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(3);
    expect(text).toContain("1,234,567.89");
  });

  it("月度图与趋势图的月份数都等于 mock 月份数，且没有 NaN 属性", () => {
    const { container } = renderPanel();
    expect(screen.getByTestId("monthly-chart").getAttribute("data-month-count")).toBe(String(MONTHS.length));
    expect(screen.getByTestId("trend-lines").getAttribute("data-month-count")).toBe(String(MONTHS.length));
    const polylines = [...container.querySelectorAll("polyline")];
    expect(polylines.length).toBeGreaterThan(0);
    for (const line of polylines) {
      expect(line.getAttribute("points") ?? "").not.toContain("NaN");
    }
    expect(container.innerHTML).not.toContain("NaN");
    expect(container.innerHTML).not.toContain("Infinity");
  });

  it("漏斗首阶段数量与 mock 一致，且条形宽度按首阶段为满格", () => {
    renderPanel();
    const first = screen.getByTestId("funnel-row-" + FUNNEL_KEYS[0]);
    expect(first.getAttribute("data-count")).toBe(String(FUNNEL_COUNTS[FUNNEL_KEYS[0]]));
    expect(screen.getByTestId("funnel-bar-" + FUNNEL_KEYS[0]).getAttribute("data-width-pct")).toBe("100");
    expect(screen.getByTestId("funnel-rate-" + FUNNEL_KEYS[0])).toHaveTextContent("—");
  });

  it("趋势图例写明无样本月份，并给出断点说明", () => {
    renderPanel();
    const note = screen.getByTestId("trend-empty-note");
    expect(note.textContent).toContain("该月无样本");
    expect(note.textContent).toContain("2025-11");
  });

  it("面板顶部的本季签约额与指标卡用的是同一个格式化结果", () => {
    renderPanel();
    expect(screen.getByTestId("panel-head-amount").textContent).toContain("1,234,567.89");
    const cents = screen.getByTestId("kpi-signed-amount").getAttribute("data-amount-cents");
    expect(cents).toBe(String(KPI.signedAmountCents));
  });
});
