export type WeatherTipInput = {
  dateKey: string;
  currentCode: number;
  maxTempC: number;
  minTempC: number;
  windKmh: number;
  willRainToday: boolean;
};

export function pickWeatherTips(input: WeatherTipInput): string[] {
  const lines: string[] = [];
  if (input.willRainToday) {
    lines.push('今日预报有降水，出门可带伞或留意路况。');
  }
  if (input.maxTempC - input.minTempC >= 8) {
    lines.push('昼夜温差较大，适时增减衣物。');
  }
  if (input.windKmh >= 25) {
    lines.push('风力偏大，注意防风与高空坠物。');
  }
  if (input.currentCode === 0 || input.currentCode === 1) {
    lines.push('天气较通透，适合户外活动。');
  }
  if (lines.length === 0) {
    lines.push('关注气温变化，保持舒适节奏。');
  }
  return lines;
}
