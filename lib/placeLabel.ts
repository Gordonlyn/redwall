/**
 * 用坐标反查可读地名（无「GPS」文案），供 IP 失败时的兜底展示。
 */
export async function fetchPlaceLabelFromCoords(
  latitude: number,
  longitude: number
): Promise<string | null> {
  try {
    const q = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      localityLanguage: 'zh',
    });
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?${q.toString()}`
    );
    if (!res.ok) return null;
    const j = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    const city = (j.city || j.locality || j.principalSubdivision || '').trim();
    const country = (j.countryName || '').trim();
    if (city && country) return `${city} · ${country}`;
    if (city) return city;
    if (country) return country;
    return null;
  } catch {
    return null;
  }
}
