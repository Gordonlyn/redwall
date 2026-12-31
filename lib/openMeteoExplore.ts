import { wmoWeatherLabel } from '@/lib/wmoWeather';

export type WeatherMoment = {
  label: string;
  timeLabel: string;
  tempC: number;
  summary: string;
};

export type ExploreWeatherBundle = {
  timeZone: string;
  utcOffsetSeconds: number;
  sunriseIso: string;
  sunsetIso: string;
  maxTempTimeIso: string;
  current: {
    summary: string;
    tempC: number;
    apparentC: number;
    humidityPct: number;
    windKmh: number;
    code: number;
  };
  moments: {
    sunrise: WeatherMoment;
    maxTemp: WeatherMoment;
    sunset: WeatherMoment;
  };
  willRainToday: boolean;
  maxTempC: number;
  minTempC: number;
};

type OmHourly = {
  time: string[];
  temperature_2m: number[];
  weather_code: number[];
};

type OmDaily = {
  time: string[];
  sunrise: string[];
  sunset: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
};

type OmCurrent = {
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  wind_speed_10m: number;
  weather_code: number;
};

function isRainCode(code: number): boolean {
  return (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code === 95 ||
    code === 96 ||
    code === 99
  );
}

function parseIsoLocal(iso: string): Date {
  return new Date(iso);
}

export function formatHHmmFromOpenMeteoLocal(iso: string): string {
  const m = iso.match(/T(\d{2}):(\d{2})/);
  if (m) return `${m[1]}:${m[2]}`;
  const d = parseIsoLocal(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function wallTimeToUtcDate(
  isoLocal: string,
  utcOffsetSeconds: number
): Date | null {
  const m = isoLocal.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/
  );
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const h = Number(m[4]);
  const mi = Number(m[5]);
  const ms = Date.UTC(y, mo - 1, d, h, mi, 0, 0) - utcOffsetSeconds * 1000;
  return new Date(ms);
}

function dayKeyFromIso(iso: string): string {
  return iso.slice(0, 10);
}

function closestHourIndex(times: string[], targetIso: string): number {
  const t0 = parseIsoLocal(targetIso).getTime();
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const d = Math.abs(parseIsoLocal(times[i]).getTime() - t0);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

export async function fetchExploreWeatherBundle(
  latitude: number,
  longitude: number
): Promise<ExploreWeatherBundle> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'wind_speed_10m',
      'weather_code',
    ].join(','),
    hourly: ['temperature_2m', 'weather_code'].join(','),
    daily: ['sunrise', 'sunset', 'temperature_2m_max', 'temperature_2m_min'].join(','),
    timezone: 'auto',
    forecast_days: '2',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  const data = (await res.json()) as {
    utc_offset_seconds: number;
    timezone: string;
    current: OmCurrent;
    hourly: OmHourly;
    daily: OmDaily;
  };

  const c = data.current;
  if (!c) throw new Error('no current');

  const utcOffsetSeconds = data.utc_offset_seconds ?? 0;
  const timeZone = data.timezone ?? 'UTC';

  const hourly = data.hourly;
  const daily = data.daily;
  if (!hourly?.time?.length || !daily?.time?.[0] || !daily?.sunrise?.[0] || !daily?.sunset?.[0]) {
    throw new Error('incomplete forecast');
  }

  const todayKey = daily.time[0].slice(0, 10);
  const indicesToday = hourly.time
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => dayKeyFromIso(t) === todayKey)
    .map(({ i }) => i);

  if (indicesToday.length === 0) throw new Error('no hourly today');

  let maxIdx = indicesToday[0];
  let maxT = hourly.temperature_2m[maxIdx];
  for (const i of indicesToday) {
    const v = hourly.temperature_2m[i];
    if (v > maxT) {
      maxT = v;
      maxIdx = i;
    }
  }

  const sunriseIso = daily.sunrise[0];
  const sunsetIso = daily.sunset[0];
  const idxSunrise = closestHourIndex(hourly.time, sunriseIso);
  const idxSunset = closestHourIndex(hourly.time, sunsetIso);

  const maxTempC = daily.temperature_2m_max[0] ?? maxT;
  const minTempC = daily.temperature_2m_min[0] ?? maxT;

  const willRainToday = indicesToday.some((i) => isRainCode(hourly.weather_code[i]));

  const round1 = (n: number) => Math.round(n * 10) / 10;

  const mkMoment = (
    label: string,
    displayTimeIso: string,
    idx: number
  ): WeatherMoment => ({
    label,
    timeLabel: formatHHmmFromOpenMeteoLocal(displayTimeIso),
    tempC: round1(hourly.temperature_2m[idx]),
    summary: wmoWeatherLabel(hourly.weather_code[idx]),
  });

  return {
    timeZone,
    utcOffsetSeconds,
    sunriseIso,
    sunsetIso,
    maxTempTimeIso: hourly.time[maxIdx],
    current: {
      summary: wmoWeatherLabel(c.weather_code),
      tempC: round1(c.temperature_2m),
      apparentC: round1(c.apparent_temperature),
      humidityPct: Math.round(c.relative_humidity_2m),
      windKmh: round1(c.wind_speed_10m),
      code: c.weather_code,
    },
    moments: {
      sunrise: mkMoment('日出', sunriseIso, idxSunrise),
      maxTemp: {
        label: '今日最高温',
        timeLabel: `约 ${formatHHmmFromOpenMeteoLocal(hourly.time[maxIdx])}`,
        tempC: round1(maxTempC),
        summary: wmoWeatherLabel(hourly.weather_code[maxIdx]),
      },
      sunset: mkMoment('日落', sunsetIso, idxSunset),
    },
    willRainToday,
    maxTempC: round1(maxTempC),
    minTempC: round1(minTempC),
  };
}
