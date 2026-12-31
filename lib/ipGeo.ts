export type IpGeoResult = {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
};

/**
 * 用公网 IP 粗定位城市与坐标（无需设备 GPS）。
 * 失败时返回 null，由上层回退到 GPS + 反查地名。
 */
export async function fetchApproxLocationByIp(): Promise<IpGeoResult | null> {
  const tryIpWho = async (): Promise<IpGeoResult | null> => {
    const res = await fetch('https://ipwho.is/');
    if (!res.ok) return null;
    const j = (await res.json()) as {
      success?: boolean;
      city?: string;
      country?: string;
      latitude?: number | string;
      longitude?: number | string;
    };
    if (j.success === false) return null;
    const lat = typeof j.latitude === 'number' ? j.latitude : Number(j.latitude);
    const lon = typeof j.longitude === 'number' ? j.longitude : Number(j.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      city: String(j.city || '').trim() || '当前网络',
      country: String(j.country || '').trim(),
      latitude: lat,
      longitude: lon,
    };
  };

  const tryGeoJs = async (): Promise<IpGeoResult | null> => {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
    if (!res.ok) return null;
    const j = (await res.json()) as {
      city?: string;
      country?: string;
      latitude?: string;
      longitude?: string;
    };
    const lat = Number(j.latitude);
    const lon = Number(j.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      city: String(j.city || '').trim() || '当前网络',
      country: String(j.country || '').trim(),
      latitude: lat,
      longitude: lon,
    };
  };

  const tryIpApiCo = async (): Promise<IpGeoResult | null> => {
    const res = await fetch('https://ipapi.co/json/');
    if (!res.ok) return null;
    const j = (await res.json()) as {
      error?: boolean;
      city?: string;
      country_name?: string;
      latitude?: number;
      longitude?: number;
    };
    if (j.error) return null;
    if (typeof j.latitude !== 'number' || typeof j.longitude !== 'number') return null;
    return {
      city: String(j.city || '').trim() || '当前网络',
      country: String(j.country_name || '').trim(),
      latitude: j.latitude,
      longitude: j.longitude,
    };
  };

  try {
    return (await tryIpWho()) ?? (await tryIpApiCo()) ?? (await tryGeoJs());
  } catch {
    return null;
  }
}
