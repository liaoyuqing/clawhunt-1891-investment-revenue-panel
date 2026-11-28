import { formatCents } from "../lib/money";
import { formatOneDecimal } from "../lib/chartScale";
import type { KpiDataset } from "../mocks/dashboard";

/**
 * 四张指标卡：签约数、签约额、平均签约周期、季度目标完成度。
 * 签约额与目标金额都按「分」进入，展示前统一经 formatCents 转成带千分位的元。
 */

export interface CompletionView {
  /** 真实完成度百分比数值（可能 > 100），保留一位小数。 */
  percent: number;
  /** 进度条宽度百分比，封顶 100。 */
  barWidthPct: number;
  /** 是否超过 100%，用于超量标识。 */
  over: boolean;
  /** 展示文案，形如 112.4%。 */
  text: string;
}

export function computeCompletion(achievedCents: number, targetCents: number): CompletionView {
  if (!Number.isFinite(targetCents) || targetCents <= 0) {
    return { percent: 0, barWidthPct: 0, over: false, text: "—" };
  }
  const percent = Math.round((achievedCents / targetCents) * 1000) / 10;
  return {
    percent,
    barWidthPct: Math.max(0, Math.min(100, percent)),
    over: percent > 100,
    text: formatOneDecimal(percent) + "%",
  };
}

interface KpiCardsProps {
  data: KpiDataset;
}

export function KpiCards({ data }: KpiCardsProps) {
  const completion = computeCompletion(data.signedAmountCents, data.quarterTargetCents);

  return (
    <div className="inv-kpis" data-testid="kpi-cards" data-kpi-count="4">
      <section className="inv-kpi" data-testid="kpi-signed-count" data-raw={data.signedCount}>
        <p className="inv-kpi-label">签约数</p>
        <p className="inv-kpi-value">{data.signedCount}</p>
        <p className="inv-kpi-unit">家</p>
      </section>

      <section
        className="inv-kpi"
        data-testid="kpi-signed-amount"
        data-amount-cents={data.signedAmountCents}
        data-amount-text={formatCents(data.signedAmountCents)}
      >
        <p className="inv-kpi-label">签约额</p>
        <p className="inv-kpi-value" data-testid="kpi-signed-amount-value">
          {formatCents(data.signedAmountCents)}
        </p>
        <p className="inv-kpi-unit">元</p>
      </section>

      <section className="inv-kpi" data-testid="kpi-avg-cycle" data-raw={data.avgCycleDays}>
        <p className="inv-kpi-label">平均签约周期</p>
        <p className="inv-kpi-value">{formatOneDecimal(data.avgCycleDays)}</p>
        <p className="inv-kpi-unit">天</p>
      </section>

      <section
        className="inv-kpi inv-kpi-progress"
        data-testid="kpi-completion"
        data-percent={completion.percent}
        data-over={completion.over ? "true" : "false"}
        data-bar-width={completion.barWidthPct}
      >
        <p className="inv-kpi-label">季度目标完成度</p>
        <p className="inv-kpi-value" data-testid="completion-text">
          {completion.text}
        </p>
        <div className="inv-progress" role="progressbar" aria-valuenow={completion.percent} aria-valuemin={0} aria-valuemax={100}>
          <span
            className="inv-progress-fill"
            data-testid="completion-bar"
            data-width-pct={completion.barWidthPct}
            style={{ width: completion.barWidthPct + "%" }}
          />
        </div>
        {completion.over ? (
          <span className="inv-over-tag" data-testid="completion-over-tag">
            超季度目标
          </span>
        ) : null}
        <p
          className="inv-kpi-note"
          data-testid="completion-target"
          data-amount-cents={data.quarterTargetCents}
          data-amount-text={formatCents(data.quarterTargetCents)}
        >
          {"目标 " + formatCents(data.quarterTargetCents) + " 元"}
        </p>
      </section>
    </div>
  );
}
