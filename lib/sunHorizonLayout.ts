import { wallTimeToUtcDate } from '@/lib/openMeteoExplore';

export type SunHorizonLayoutInput = {
  width: number;
  sunriseIso: string;
  sunsetIso: string;
  maxTempTimeIso: string;
  utcOffsetSeconds: number;
};

export type SunHorizonLayout = {
  width: number;
  hy: number;
  h: number;
  arcPath: string;
  pSr: { x: number; y: number };
  pMx: { x: number; y: number };
  pSs: { x: number; y: number };
  horizonX1: number;
  horizonX2: number;
};

export function computeSunHorizonLayout({
  width,
  sunriseIso,
  sunsetIso,
  maxTempTimeIso,
  utcOffsetSeconds,
}: SunHorizonLayoutInput): SunHorizonLayout | null {
  const sr = wallTimeToUtcDate(sunriseIso, utcOffsetSeconds);
  const ss = wallTimeToUtcDate(sunsetIso, utcOffsetSeconds);
  const tm = wallTimeToUtcDate(maxTempTimeIso, utcOffsetSeconds);
  if (!sr || !ss || !tm) return null;

  const pad = 12;
  const hy = 78;
  const h = 92;
  const xLeft = pad;
  const xRight = width - pad;
  const span = Math.max(1, xRight - xLeft);

  /** 隆起高度：略低于半宽，整体更平缓、接近「正弦半波」观感 */
  const amplitude = Math.min(58, span * 0.3);

  const t0 = sr.getTime();
  const t1 = ss.getTime();

  const frac = (t: number) => {
    if (t1 <= t0) return 0.5;
    return Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  };

  const fMax = frac(tm.getTime());

  /**
   * y = hy - A·sin²(πs)，s∈[0,1] 对应日出→日落。
   * 在 s=0、1 处切线水平，比半圆弧更顺滑、平缓。
   */
  const ptOnCurve = (s: number) => {
    const k = Math.sin(Math.PI * s);
    const lift = amplitude * k * k;
    return { x: xLeft + s * span, y: hy - lift };
  };

  const pSr = ptOnCurve(0);
  const pMx = ptOnCurve(fMax);
  const pSs = ptOnCurve(1);

  const segments = 72;
  const first = ptOnCurve(0);
  const parts: string[] = [`M ${first.x} ${first.y}`];
  for (let i = 1; i <= segments; i++) {
    const p = ptOnCurve(i / segments);
    parts.push(`L ${p.x} ${p.y}`);
  }
  const arcPath = parts.join(' ');

  return {
    width,
    hy,
    h,
    arcPath,
    pSr,
    pMx,
    pSs,
    horizonX1: pad,
    horizonX2: width - pad,
  };
}
