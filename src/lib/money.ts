/**
 * 金额格式化：把以「分」为单位的整数金额转成带千分位、固定两位小数的「元」字符串。
 *
 * 全程不出现除法与浮点路径：先把整数拆成十进制字符串，再按「末两位是分、其余是元」
 * 切成两段，最后对「元」段每三位插一个分隔符。因此大额（Number.MAX_SAFE_INTEGER）
 * 与负数都逐位可复现，也不受运行环境 locale 影响（不使用任何本地化格式化接口）。
 */

/** 分在十进制里的位数：末两位属于「分」，其余属于「元」。 */
const CENT_DIGITS = 2;

/**
 * 给纯数字串按三位一组插入千分位分隔符。
 * 从右往左每取三位作为一段，剩余部分作为最高段；纯字符串切片，不做数值转换。
 */
export function groupThousands(digits: string): string {
  if (digits.length <= 3) return digits;
  const parts: string[] = [];
  let end = digits.length;
  while (end > 3) {
    parts.unshift(digits.slice(end - 3, end));
    end -= 3;
  }
  parts.unshift(digits.slice(0, end));
  return parts.join(",");
}

/**
 * 整数分 → 带千分位与两位小数的元字符串。
 * 例：123456789 → "1,234,567.89"；-123456789 → "-1,234,567.89"；0 → "0.00"。
 */
export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) return "—";
  const whole = Math.trunc(cents);
  const negative = whole < 0;
  const digits = String(Math.abs(whole)).padStart(CENT_DIGITS + 1, "0");
  const cut = digits.length - CENT_DIGITS;
  const yuan = digits.slice(0, cut);
  const fen = digits.slice(cut);
  return (negative ? "-" : "") + groupThousands(yuan) + "." + fen;
}

/** 金额单位标注：面板上「元」的写法统一走这里，避免各处各写一套。 */
export const MONEY_UNIT = "元";

/** 把金额按「元」标注拼成一行文案，例："890,500.00 元"。 */
export function formatCentsWithUnit(cents: number): string {
  return formatCents(cents) + " " + MONEY_UNIT;
}
