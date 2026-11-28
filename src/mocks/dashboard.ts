import type { FunnelKey } from "../lib/funnel";
import { FUNNEL_KEYS } from "../lib/funnel";

/**
 * 本单全部为虚构演示数据：不出现真实企业名、真实人名与真实联系方式。
 * 金额一律以「分」为整数存储，面板显示时统一走 src/lib/money.ts 的格式化工具。
 */

/** 面板路由。 */
export const PANEL_ROUTE = "/dashboard/investment";

/** 统计区间文案。 */
export const PERIOD_LABEL = "2026 年度第二季度（4—6 月）";

/** 四张指标卡的数据源。 */
export interface KpiDataset {
  /** 签约数（家）。 */
  signedCount: number;
  /** 签约额（分）。 */
  signedAmountCents: number;
  /** 平均签约周期（天，一位小数）。 */
  avgCycleDays: number;
  /** 季度目标金额（分），用于完成度与超量判断。 */
  quarterTargetCents: number;
}

export const KPI: KpiDataset = {
  signedCount: 38,
  signedAmountCents: 123456789,
  avgCycleDays: 26.4,
  quarterTargetCents: 109836290,
};

/** 漏斗六阶段数量：严格递减，首阶段 > 0。 */
export const FUNNEL_COUNTS: Record<FunnelKey, number> = {
  lead: 500,
  contact: 320,
  visit: 186,
  talk: 92,
  sign: 38,
  settle: 31,
};

/** 漏斗阶段断言：键序与 FUNNEL_KEYS 完全一致，漏一个就在启动时报错。 */
export const FUNNEL_KEYS_ASSERTED: readonly FunnelKey[] = FUNNEL_KEYS;

/** 月度签约额（分），近 12 个月，按时间正序。 */
export interface MonthPoint {
  /** 月份标签，形如 2026-01。 */
  month: string;
  /** 当月签约额（分）。0 表示当月无签约。 */
  amountCents: number;
}

export const MONTHS: MonthPoint[] = [
  { month: "2025-07", amountCents: 7200000 },
  { month: "2025-08", amountCents: 8100000 },
  { month: "2025-09", amountCents: 6600000 },
  { month: "2025-10", amountCents: 9450000 },
  { month: "2025-11", amountCents: 0 },
  { month: "2025-12", amountCents: 8700000 },
  { month: "2026-01", amountCents: 10200000 },
  { month: "2026-02", amountCents: 7800000 },
  { month: "2026-03", amountCents: 9300000 },
  { month: "2026-04", amountCents: 10800000 },
  { month: "2026-05", amountCents: 8400000 },
  { month: "2026-06", amountCents: 12000000 },
];

/** 月度目标金额（分）：与柱共用同一坐标系的目标线取值。 */
export const MONTHLY_TARGET_CENTS = 9000000;

/** 趋势三序列的原始整数计数，转化率由 src/lib/trend.ts 现算。 */
export const TREND_RAW = {
  months: MONTHS.map((item) => item.month),
  leads: [420, 452, 388, 470, 0, 405, 468, 442, 0, 495, 512, 534],
  visits: [168, 179, 150, 188, 0, 158, 186, 172, 175, 196, 205, 214],
  signs: [22, 25, 19, 27, 0, 21, 26, 24, 23, 29, 31, 33],
};

/** 月度签约额的当月最大值（分），画图时与目标线取较大者作 y 轴上限。 */
export function maxMonthCents(months: readonly MonthPoint[]): number {
  let max = 0;
  for (const item of months) {
    if (item.amountCents > max) max = item.amountCents;
  }
  return max;
}
