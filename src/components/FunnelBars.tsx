import { buildFunnelRows, formatCount, formatRate, overallConversion } from "../lib/funnel";
import type { FunnelKey } from "../lib/funnel";

interface FunnelBarsProps {
  counts: Record<FunnelKey, number>;
}

/**
 * 六阶段横向条形图：一条一段，条形右侧两列分别是数量与相对上一阶段的转化率。
 * 第一阶段没有上一阶段，两列中的转化率显示破折号；分母为 0 时同样显示破折号，
 * 不会出现 NaN / Infinity，也不会用 0.00% 冒充。
 */
export function FunnelBars({ counts }: FunnelBarsProps) {
  const rows = buildFunnelRows(counts);
  const overall = overallConversion(counts);

  return (
    <div className="inv-funnel" data-testid="funnel-bars" data-stage-count={rows.length}>
      <p className="inv-funnel-overall" data-testid="funnel-overall">
        {"整体转化率（末阶段 / 首阶段）：" + formatRate(overall)}
      </p>
      <div className="inv-funnel-head" aria-hidden="true">
        <span>阶段</span>
        <span>数量</span>
        <span>转化率</span>
      </div>
      {rows.map((row) => (
        <div
          key={row.key}
          className="inv-funnel-row"
          data-testid={"funnel-row-" + row.key}
          data-stage={row.key}
          data-count={row.count}
          data-rate={row.rate === null ? "none" : row.rate}
          data-empty-rate={row.rate === null ? "true" : "false"}
        >
          <span className="inv-funnel-stage" data-testid={"funnel-label-" + row.key}>
            {row.label}
          </span>
          <span className="inv-funnel-track">
            <span
              className="inv-funnel-fill"
              data-testid={"funnel-bar-" + row.key}
              data-width-pct={row.widthPct}
              style={{ width: row.widthPct + "%" }}
            />
          </span>
          <span className="inv-funnel-count" data-testid={"funnel-count-" + row.key}>
            {formatCount(row.count)}
          </span>
          <span className="inv-funnel-rate" data-testid={"funnel-rate-" + row.key}>
            {formatRate(row.rate)}
          </span>
        </div>
      ))}
    </div>
  );
}
