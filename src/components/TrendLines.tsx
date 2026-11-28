import { makeLinearScale } from "../lib/chartScale";
import { contiguousRuns, emptyMonths, pointTooltip, seriesMax } from "../lib/trend";
import type { TrendSeries } from "../lib/trend";

interface TrendLinesProps {
  series: readonly TrendSeries[];
  /** 月份轴（近 12 个月），两条序列共用。 */
  months: readonly string[];
}

const CHART = { width: 760, height: 240, padTop: 16, padBottom: 40, padLeft: 56, padRight: 20 };

/**
 * 两个转化率的月度趋势折线：两条线共用同一个 x 轴与同一套 y 比例。
 * 分母为 0 的月份 value 为 null，该处断开：不连线、不外推，图例旁注明「该月无样本」。
 */
export function TrendLines({ series, months }: TrendLinesProps) {
  const plotWidth = CHART.width - CHART.padLeft - CHART.padRight;
  const plotHeight = CHART.height - CHART.padTop - CHART.padBottom;
  const max = Math.max(seriesMax(series), 1);
  const y = makeLinearScale(max, plotHeight, CHART.padTop);
  const step = plotWidth / Math.max(months.length - 1, 1);
  const x = (index: number) => CHART.padLeft + index * step;
  const empties = emptyMonths(series);

  return (
    <div className="inv-trend" data-testid="trend-lines" data-month-count={months.length}>
      <svg
        className="inv-chart-svg"
        data-testid="trend-svg"
        width={CHART.width}
        height={CHART.height}
        viewBox={"0 0 " + CHART.width + " " + CHART.height}
        role="img"
        aria-label="两个转化率的月度趋势"
      >
        <line
          className="inv-axis"
          x1={CHART.padLeft}
          y1={y(0)}
          x2={CHART.padLeft + plotWidth}
          y2={y(0)}
        />
        {series.map((item) => (
          <g key={item.key} data-testid={"trend-series-" + item.key} data-color={item.color}>
            {contiguousRuns(item.points).map((run, runIndex) => {
              const points = run
                .map((point) => {
                  const index = months.indexOf(point.month);
                  return x(index) + "," + y(point.value as number);
                })
                .join(" ");
              return (
                <polyline
                  key={item.key + "-run-" + runIndex}
                  className="inv-trend-line"
                  data-testid={"trend-line-" + item.key + "-" + runIndex}
                  data-point-count={run.length}
                  points={points}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={2}
                />
              );
            })}
            {item.points.map((point) => {
              const index = months.indexOf(point.month);
              const defined = point.value !== null;
              return (
                <circle
                  key={item.key + "-" + point.month}
                  className={defined ? "inv-trend-dot" : "inv-trend-dot inv-trend-dot-empty"}
                  data-testid={"trend-dot-" + item.key + "-" + point.month}
                  data-month={point.month}
                  data-value={defined ? point.value : "none"}
                  data-empty={defined ? "false" : "true"}
                  cx={x(index)}
                  cy={defined ? y(point.value as number) : y(0)}
                  r={defined ? 3.2 : 0}
                  fill={item.color}
                >
                  <title>{pointTooltip(item, point)}</title>
                </circle>
              );
            })}
          </g>
        ))}
        {months.map((month, index) => (
          <text
            key={"m-" + month}
            className="inv-axis-label"
            x={x(index)}
            y={CHART.height - 18}
            textAnchor="middle"
          >
            {month.slice(5)}
          </text>
        ))}
      </svg>
      <ul className="inv-legend" data-testid="trend-legend">
        {series.map((item) => (
          <li key={item.key} className="inv-legend-item" data-testid={"trend-legend-" + item.key}>
            <span className="inv-legend-swatch" style={{ background: item.color }} />
            {item.label}
          </li>
        ))}
        {empties.length > 0 ? (
          <li className="inv-legend-note" data-testid="trend-empty-note">
            {"该月无样本（断点）：" + empties.join("、")}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
