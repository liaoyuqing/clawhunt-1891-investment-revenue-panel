import { KPI, MONTHS, MONTHLY_TARGET_CENTS, PANEL_ROUTE, PERIOD_LABEL, FUNNEL_COUNTS, TREND_RAW } from "../mocks/dashboard";
import { buildTrendSeries } from "../lib/trend";
import { formatCents } from "../lib/money";
import { KpiCards } from "../components/KpiCards";
import { FunnelBars } from "../components/FunnelBars";
import { MonthlyRevenue } from "../components/MonthlyRevenue";
import { TrendLines } from "../components/TrendLines";

/**
 * 招商与营收面板。数据全部来自 src/mocks/dashboard.ts；接口按工单要求先用 mock，
 * 接 S2-WB 工作台数据服务时把 mock 换成请求即可，组件层不需要改。
 */
export function InvestmentPanel() {
  const trendSeries = buildTrendSeries(TREND_RAW);

  return (
    <main className="inv-panel" data-testid="investment-panel" data-route={PANEL_ROUTE} data-period={PERIOD_LABEL}>
      <header className="inv-panel-head">
        <div>
          <h1 className="inv-panel-title">招商与营收面板</h1>
          <p className="inv-panel-subtitle">
            {"统计区间 " + PERIOD_LABEL + "；金额以「分」为整数存储，展示时统一格式化为带千分位的元"}
          </p>
        </div>
        <p
          className="inv-panel-amount"
          data-testid="panel-head-amount"
          data-amount-cents={KPI.signedAmountCents}
          data-amount-text={formatCents(KPI.signedAmountCents)}
        >
          {"本季签约额 " + formatCents(KPI.signedAmountCents) + " 元"}
        </p>
      </header>

      <KpiCards data={KPI} />

      <section className="inv-card" data-testid="card-funnel">
        <h2 className="inv-card-title">招商漏斗（六阶段）</h2>
        <p className="inv-card-sub">每条标注数量与相对上一阶段的转化率；第一阶段无转化率</p>
        <FunnelBars counts={FUNNEL_COUNTS} />
      </section>

      <section className="inv-card" data-testid="card-monthly">
        <h2 className="inv-card-title">月度签约额与目标线</h2>
        <p className="inv-card-sub">柱与目标线共用同一坐标系；目标线为季度月均目标</p>
        <MonthlyRevenue months={MONTHS} targetCents={MONTHLY_TARGET_CENTS} />
      </section>

      <section className="inv-card" data-testid="card-trend">
        <h2 className="inv-card-title">转化率月度趋势</h2>
        <p className="inv-card-sub">线索到访、到访签约两条线共用月份轴；无样本月份断开</p>
        <TrendLines series={trendSeries} months={TREND_RAW.months} />
      </section>

      <footer className="inv-panel-foot" data-testid="panel-foot">
        数据为虚构演示数据，接口以 mock 先行；对接工作台数据服务后替换 src/mocks/dashboard.ts 即可
      </footer>
    </main>
  );
}
