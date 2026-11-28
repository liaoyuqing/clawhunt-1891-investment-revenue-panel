/**
 * 图表比例尺：柱与线共用同一套坐标换算，避免「两个叠放的容器各算一套」导致对不齐。
 * 像素坐标以绘图区左上角为原点、y 向下为正，与 SVG 一致。
 */

/** 线性比例：值 → 像素 y。domainMax 非正时退化成 1，保证不会出现除零。 */
export function makeLinearScale(max: number, pixelHeight: number, padTop = 0) {
  const safeMax = max > 0 ? max : 1;
  return (value: number) => padTop + pixelHeight - (value / safeMax) * pixelHeight;
}

export interface BandSlot {
  /** 该槽位内柱子左边缘的像素 x。 */
  x: number;
  /** 柱宽（像素）。 */
  width: number;
  /** 该槽位中心的像素 x，折线取点用。 */
  center: number;
}

/** 等宽分槽比例：把像素宽度按 count 等分，每槽内留出 fill 比例的柱宽。 */
export function makeBandScale(count: number, pixelWidth: number, fill = 0.58) {
  const safeCount = count > 0 ? count : 1;
  const step = pixelWidth / safeCount;
  const barWidth = step * fill;
  return (index: number): BandSlot => ({
    x: index * step + (step - barWidth) / 2,
    width: barWidth,
    center: index * step + step / 2,
  });
}

/** 数值 → 保留一位小数的百分比数值（不做本地化格式化，避免 locale 差异）。 */
export function formatOneDecimal(value: number): string {
  const scaled = Math.round(value * 10);
  const whole = Math.trunc(scaled / 10);
  const frac = Math.abs(scaled - whole * 10);
  return String(whole) + "." + String(frac);
}
