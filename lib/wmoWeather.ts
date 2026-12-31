/** WMO weather interpretation (Open-Meteo weather_code) — 简短中文 */
export function wmoWeatherLabel(code: number): string {
  if (code === 0) return '晴';
  if (code === 1) return '大部晴朗';
  if (code === 2) return '少云';
  if (code === 3) return '阴';
  if (code >= 45 && code <= 48) return '雾';
  if (code >= 51 && code <= 55) return '毛毛雨';
  if (code >= 56 && code <= 57) return '冻毛毛雨';
  if (code >= 61 && code <= 65) return '雨';
  if (code >= 66 && code <= 67) return '冻雨';
  if (code >= 71 && code <= 77) return '雪';
  if (code >= 80 && code <= 82) return '阵雨';
  if (code >= 85 && code <= 86) return '阵雪';
  if (code === 95) return '雷暴';
  if (code === 96 || code === 99) return '雷暴伴冰雹';
  return '多云';
}
