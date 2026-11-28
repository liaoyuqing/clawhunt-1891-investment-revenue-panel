import { formatOneDecimal } from "./chartScale";

/**
 * 招商漏斗：六个阶段、顺序固定。转化率 = 本阶段数量 / 上一阶段数量；
 * 第一阶段没有上一阶段，显示破折号；分母为 0 时同样显示破折号，
 * 不允许出现 NaN、Infinity，也不允许用 0.00% 冒充「无数据」。
 */

export const FUNNEL_KEYS = ["lead", "contact", "visit", "talk", "sign", "settle"] as const;

export type FunnelKey = (typeof FUNNEL_KEYS)[number];

export const FUNNEL_LABELS: Record<FunnelKey, string> = {
  lead: "线索登记",
  contact: "初次联系",
  visit: "到访接待",
  talk: "商务洽谈",
  sign: "签约成交",
  settle: "入驻完成",
};

/** 无数据 / 无分母时的占位符，界面上不允许出现别的替身。 */
export const EMPTY_RATE = "—";

/**
 * 相邻两阶段的转化率（百分比，保留一位小数）。
 * previous 为 null（第一阶段）或 ≤ 0（分母为空）时返回 null，由展示层渲染占位符。
 */
export function calcStageConversion(current: number, previous: number | null): number | null {
  if (previous === null) return null;
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous <= 0 || current < 0) return null;
  return Math.round((current / previous) * 1000) / 10;
}

/** 转化率文案：null → 破折号，其余固定一位小数并带百分号。 */
export function formatRate(value: number | null): string {
  if (value === null) return EMPTY_RATE;
  return formatOneDecimal(value) + "%";
}

/** 整体转化率 = 末阶段数量 / 首阶段数量；首阶段为 0 时返回 null。 */
export function overallConversion(counts: Record<FunnelKey, number>): number | null {
  const first = counts[FUNNEL_KEYS[0]];
  const last = counts[FUNNEL_KEYS[FUNNEL_KEYS.length - 1]];
  return calcStageConversion(last, first);
}

export interface FunnelRow {
  key: FunnelKey;
  label: string;
  count: number;
  /** 相对上一阶段的转化率（百分比数值），第一阶段或分母为 0 时为 null。 */
  rate: number | null;
  /** 条形长度百分比，按首阶段归一，保留两位小数。 */
  widthPct: number;
}

/** 条形宽度百分比：以首阶段为满格，整段用整数运算后回落到两位小数。 */
export function widthPercentOf(count: number, first: number): number {
  if (!Number.isFinite(count) || !Number.isFinite(first) || first <= 0) return 0;
  const raw = Math.round((Math.min(count, first) * 10000) / first) / 100;
  return Math.max(0, Math.min(100, raw));
}

/** 由六阶段数量构造每一条漏斗行，顺序与 FUNNEL_KEYS 一致。 */
export function buildFunnelRows(counts: Record<FunnelKey, number>): FunnelRow[] {
  const first = counts[FUNNEL_KEYS[0]];
  return FUNNEL_KEYS.map((key, index) => {
    const previous = index === 0 ? null : counts[FUNNEL_KEYS[index - 1]];
    return {
      key,
      label: FUNNEL_LABELS[key],
      count: counts[key],
      rate: calcStageConversion(counts[key], previous),
      widthPct: widthPercentOf(counts[key], first),
    };
  });
}

/** 数量文案：千分位，整数。 */
export function formatCount(value: number): string {
  return groupThousandsOf(Math.trunc(value));
}

/** 整数千分位（与金额工具同一套规则，但数量不带小数）。 */
export function groupThousandsOf(value: number): string {
  const negative = value < 0;
  const digits = String(Math.abs(Math.trunc(value)));
  const parts: string[] = [];
  let end = digits.length;
  while (end > 3) {
    parts.unshift(digits.slice(end - 3, end));
    end -= 3;
  }
  parts.unshift(digits.slice(0, end));
  return (negative ? "-" : "") + parts.join(",");
}
