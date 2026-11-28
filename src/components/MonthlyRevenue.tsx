import { makeBandScale, makeLinearScale } from "../lib/chartScale";
import { formatCents } from "../lib/money";
import type { MonthPoint } from "../mocks/dashboard";

interface MonthlyRevenueProps {
  months: readonly MonthPoint[];
  /** 目标金额（分）。 */
  targetCents: number;
}

/** 绘图区尺寸（像素）。柱与目标线共用同一个 svg 与同一套 y 换算。 */
const CHART = { width: 760, height: 260, padTop: 18, padBottom: 46, padLeft: 96, padRight: 24 };

export function MonthlyRevenue({ months, targetCents }: MonthlyRevenueProps) {
  const plotWidth = CHART.width - CHART.padLeft - CHART.padRight;
  const plotHeight = CHART.height - CHART.padTop - CHART.padBottom;

  let maxMonth = 0;
  for (const item of months) {
    if (item.amountCents > maxMonth) maxMonth = item.amountCents;
  }

  /** 唯一的 y 比例：上限取「最高月额」与「目标额」的较大者，柱与线都从它算像素。 */
  const y = makeLinearScale(Math.max(maxMonth, targetCents), plotHeight, CHART.padTop);
  const band = makeBandScale(months.length, plotWidth);

  const baseY = y(0);
  const targetY = y(targetCents);
  const bars = months.map((item, index) => {
    const slot = band(index);
    const top = y(item.amountCents);
    return {
      month: item.month,
      amountCents: item.amountCents,
      x: CHART.padLeft + slot.x,
      width: slot.width,
      y: top,
      height: Math.max(0, baseY - top),
      center: CHART.padLeft + slot.center,
    };
  });

  return (
    <div className="inv-chart" data-testid="monthly-chart" data-month-count={months.length}>
      <svg
        className="inv-chart-svg"
        data-testid="monthly-svg"
        width={CHART.width}
        height={CHART.height}
        viewBox={"0 0 " + CHART.width + " " + CHART.height}
        role="img"
        aria-label="月度签约额柱状图与目标线"
        data-plot-height={plotHeight}
        data-pad-top={CHART.padTop}
        data-max-cents={Math.max(maxMonth, targetCents)}
        data-target-y={targetY.toFixed(2)}
      >
        <g data-testid="monthly-bars">
          {bars.map((bar) => (
            <rect
              key={bar.month}
              className="inv-bar"
              data-testid={"monthly-bar-" + bar.month}
              data-month={bar.month}
              data-amount-cents={bar.amountCents}
              data-amount-text={formatCents(bar.amountCents)}
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
            >
              <title>{bar.month + " " + formatCents(bar.amountCents) + " 元"}</title>
            </rect>
          ))}
        </g>
        <line
          className="inv-target-line"
          data-testid="monthly-target-line"
          data-target-cents={targetCents}
          data-target-text={formatCents(targetCents)}
          x1={CHART.padLeft}
          y1={targetY}
          x2={CHART.padLeft + plotWidth}
          y2={targetY}
        />
        <text
          className="inv-target-label"
          data-testid="monthly-target-label"
          x={CHART.padLeft + plotWidth}
          y={targetY - 6}
          textAnchor="end"
        >
          {"季度月均目标 " + formatCents(targetCents) + " 元"}
        </text>
        <line
          className="inv-axis"
          data-testid="monthly-axis"
          x1={CHART.padLeft}
          y1={baseY}
          x2={CHART.padLeft + plotWidth}
          y2={baseY}
        />
        {bars.map((bar) => (
          <text
            key={"label-" + bar.month}
            className="inv-axis-label"
            x={bar.center}
            y={CHART.height - 24}
            textAnchor="middle"
          >
            {bar.month}
          </text>
        ))}
        <text className="inv-axis-label" x={CHART.padLeft - 10} y={CHART.padTop + 4} textAnchor="end">
          {formatCents(Math.max(maxMonth, targetCents))}
        </text>
        <text className="inv-axis-label" x={CHART.padLeft - 10} y={baseY} textAnchor="end">
          0.00
        </text>
      </svg>
    </div>
  );
}
