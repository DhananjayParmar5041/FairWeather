export type TempUnit = 'F' | 'C';

export interface SavedCity {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface HourlyPoint {
  time: string; // ISO local datetime string from Open-Meteo
  hourLabel: string;
  tempC: number;
  weatherCode: number;
  precipitationProbability: number;
  isDay: boolean;
}

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  dayLabel: string;
  dateShort: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationProbability: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
}

export interface WeatherData {
  city: SavedCity;
  timezone: string;
  fetchedAt: Date;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windSpeedKmh: number;
    windDirection: number;
    precipitationMm: number;
    pressureHpa: number;
    weatherCode: number;
    isDay: boolean;
    localTime: string;
    cloudCover: number;
  };
  today: {
    highC: number;
    lowC: number;
    sunrise: string;
    sunset: string;
    uvIndexMax: number;
    precipitationProbabilityMax: number;
  };
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface CitySummary {
  cityId: string;
  tempC: number;
  weatherCode: number;
  isDay: boolean;
  highC: number;
  lowC: number;
}

export type WeatherIconKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface ConditionInfo {
  label: string;
  icon: WeatherIconKind;
  image: string;
  fallbackGradient: string;
  accentColor: string;
}

const SKY_IMAGES = {
  clearDay: '/src/assets/images/sky_clear_day_1798385774898.jpg',
  partlyCloudy: '/src/assets/images/sky_partly_cloudy_1798385774121.jpg',
  overcastRain: '/src/assets/images/sky_overcast_rain_1798385775439.jpg',
  nightCalm: '/src/assets/images/sky_night_calm_1798385773096.jpg',
};

export const DEFAULT_CITIES: SavedCity[] = [
  {
    id: '40.7128,-74.0060',
    name: 'New York',
    admin1: 'New York',
    country: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
  {
    id: '51.5072,-0.1276',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: '35.6762,139.6503',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
  {
    id: '37.7749,-122.4194',
    name: 'San Francisco',
    admin1: 'California',
    country: 'United States',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
  },
];

export function getCityId(lat: number, lon: number): string {
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

export function getConditionInfo(code: number, isDay = true): ConditionInfo {
  const nightFallback = 'linear-gradient(160deg, #1b2838 0%, #324459 60%, #5a4b45 100%)';

  if (code === 0) {
    return isDay
      ? {
          label: 'Clear sky',
          icon: 'clear-day',
          image: SKY_IMAGES.clearDay,
          fallbackGradient: 'linear-gradient(160deg, #4b8ec2 0%, #96c4e3 65%, #dceaf4 100%)',
          accentColor: '#1d4ed8',
        }
      : {
          label: 'Clear night',
          icon: 'clear-night',
          image: SKY_IMAGES.nightCalm,
          fallbackGradient: nightFallback,
          accentColor: '#334155',
        };
  }

  if (code === 1 || code === 2) {
    return isDay
      ? {
          label: code === 1 ? 'Mainly clear' : 'Partly cloudy',
          icon: 'partly-cloudy-day',
          image: SKY_IMAGES.partlyCloudy,
          fallbackGradient: 'linear-gradient(160deg, #74a5ca 0%, #bfd4e4 65%, #e9edf1 100%)',
          accentColor: '#1e4e8c',
        }
      : {
          label: code === 1 ? 'Mostly clear' : 'Partly cloudy',
          icon: 'partly-cloudy-night',
          image: SKY_IMAGES.nightCalm,
          fallbackGradient: nightFallback,
          accentColor: '#334155',
        };
  }

  if (code === 3) {
    return {
      label: 'Overcast',
      icon: 'cloudy',
      image: isDay ? SKY_IMAGES.overcastRain : SKY_IMAGES.nightCalm,
      fallbackGradient: isDay
        ? 'linear-gradient(160deg, #64748b 0%, #94a3b8 65%, #cbd5e1 100%)'
        : nightFallback,
      accentColor: '#475569',
    };
  }

  if (code === 45 || code === 48) {
    return {
      label: code === 48 ? 'Rime fog' : 'Foggy',
      icon: 'fog',
      image: isDay ? SKY_IMAGES.overcastRain : SKY_IMAGES.nightCalm,
      fallbackGradient: 'linear-gradient(160deg, #6b7280 0%, #9ca3af 65%, #d1d5db 100%)',
      accentColor: '#475569',
    };
  }

  if (code >= 51 && code <= 57) {
    return {
      label: 'Drizzle',
      icon: 'drizzle',
      image: SKY_IMAGES.overcastRain,
      fallbackGradient: 'linear-gradient(160deg, #4b5563 0%, #6b7f93 65%, #9caab8 100%)',
      accentColor: '#2563eb',
    };
  }

  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    const label =
      code === 65 || code === 82
        ? 'Heavy rain'
        : code === 66 || code === 67
          ? 'Freezing rain'
          : code >= 80
            ? 'Rain showers'
            : 'Rain';
    return {
      label,
      icon: 'rain',
      image: SKY_IMAGES.overcastRain,
      fallbackGradient: 'linear-gradient(160deg, #3b4b5c 0%, #5c7185 65%, #8a9eb0 100%)',
      accentColor: '#1d4ed8',
    };
  }

  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      label: code === 75 || code === 86 ? 'Heavy snow' : 'Snow',
      icon: 'snow',
      image: isDay ? SKY_IMAGES.overcastRain : SKY_IMAGES.nightCalm,
      fallbackGradient: 'linear-gradient(160deg, #64748b 0%, #94a3b8 65%, #e2e8f0 100%)',
      accentColor: '#3b82f6',
    };
  }

  if (code >= 95) {
    return {
      label: 'Thunderstorm',
      icon: 'storm',
      image: SKY_IMAGES.overcastRain,
      fallbackGradient: 'linear-gradient(160deg, #1e293b 0%, #3b4c63 65%, #64748b 100%)',
      accentColor: '#1e3a8a',
    };
  }

  return {
    label: 'Fair',
    icon: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
    image: isDay ? SKY_IMAGES.partlyCloudy : SKY_IMAGES.nightCalm,
    fallbackGradient: 'linear-gradient(160deg, #6b9ec4 0%, #bfd4e4 65%, #e9edf1 100%)',
    accentColor: '#1d4ed8',
  };
}

export function formatTemp(tempC: number, unit: TempUnit): number {
  if (unit === 'C') return Math.round(tempC);
  return Math.round((tempC * 9) / 5 + 32);
}

export function formatWind(speedKmh: number, unit: TempUnit): { value: number; label: string } {
  if (unit === 'C') {
    return { value: Math.round(speedKmh), label: 'km/h' };
  }
  return { value: Math.round(speedKmh * 0.621371), label: 'mph' };
}

export function compassDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
}

export function uvDescription(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

export function formatIsoClockTime(iso: string): string {
  // Expected format: YYYY-MM-DDTHH:MM
  const timePart = iso.split('T')[1];
  if (!timePart) return '';
  const [hhStr, mmStr] = timePart.split(':');
  const hh = Number(hhStr);
  const mm = mmStr ?? '00';
  if (Number.isNaN(hh)) return timePart;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${mm} ${suffix}`;
}

function formatHourShort(iso: string): string {
  const timePart = iso.split('T')[1];
  if (!timePart) return '';
  const hh = Number(timePart.split(':')[0]);
  if (Number.isNaN(hh)) return timePart;
  if (hh === 0) return '12 AM';
  if (hh === 12) return '12 PM';
  return hh < 12 ? `${hh} AM` : `${hh - 12} PM`;
}

function formatDayInfo(dateStr: string, index: number): { dayLabel: string; dateShort: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('en-US', {
    weekday: index === 0 ? 'short' : 'long',
    timeZone: 'UTC',
  }).format(dt);
  const dateShort = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt);

  return {
    dayLabel: index === 0 ? 'Today' : weekday,
    dateShort,
  };
}

export function formatCityDisplay(city: SavedCity): string {
  const parts = [city.name];
  if (city.admin1 && city.admin1.toLowerCase() !== city.name.toLowerCase()) {
    parts.push(city.admin1);
  }
  return parts.join(', ');
}

export async function fetchWeather(city: SavedCity): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: city.latitude.toString(),
    longitude: city.longitude.toString(),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Could not load weather right now. Please try again.');
  }

  const data = await res.json();
  const currentTimeStr: string = data.current.time;
  const currentHourPrefix = currentTimeStr.slice(0, 13);

  const hourlyTimes: string[] = data.hourly.time;
  let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const hourly: HourlyPoint[] = hourlyTimes.slice(startIdx, startIdx + 24).map((t, i) => ({
    time: t,
    hourLabel: i === 0 ? 'Now' : formatHourShort(t),
    tempC: data.hourly.temperature_2m[startIdx + i],
    weatherCode: data.hourly.weather_code[startIdx + i],
    precipitationProbability: data.hourly.precipitation_probability?.[startIdx + i] ?? 0,
    isDay: Boolean(data.hourly.is_day?.[startIdx + i] ?? 1),
  }));

  const daily: DailyPoint[] = data.daily.time.map((dateStr: string, i: number) => {
    const { dayLabel, dateShort } = formatDayInfo(dateStr, i);
    return {
      date: dateStr,
      dayLabel,
      dateShort,
      weatherCode: data.daily.weather_code[i],
      tempMaxC: data.daily.temperature_2m_max[i],
      tempMinC: data.daily.temperature_2m_min[i],
      precipitationProbability: data.daily.precipitation_probability_max?.[i] ?? 0,
      sunrise: data.daily.sunrise[i],
      sunset: data.daily.sunset[i],
      uvIndexMax: data.daily.uv_index_max?.[i] ?? 0,
    };
  });

  const today = daily[0];

  return {
    city: { ...city, timezone: data.timezone || city.timezone },
    timezone: data.timezone || 'UTC',
    fetchedAt: new Date(),
    current: {
      tempC: data.current.temperature_2m,
      feelsLikeC: data.current.apparent_temperature,
      humidity: Math.round(data.current.relative_humidity_2m),
      windSpeedKmh: data.current.wind_speed_10m,
      windDirection: data.current.wind_direction_10m ?? 0,
      precipitationMm: data.current.precipitation ?? 0,
      pressureHpa: Math.round(data.current.surface_pressure ?? 1013),
      weatherCode: data.current.weather_code,
      isDay: Boolean(data.current.is_day),
      localTime: formatIsoClockTime(currentTimeStr),
      cloudCover: Math.round(data.current.cloud_cover ?? 0),
    },
    today: {
      highC: today?.tempMaxC ?? data.current.temperature_2m,
      lowC: today?.tempMinC ?? data.current.temperature_2m,
      sunrise: today ? formatIsoClockTime(today.sunrise) : '—',
      sunset: today ? formatIsoClockTime(today.sunset) : '—',
      uvIndexMax: today?.uvIndexMax ?? 0,
      precipitationProbabilityMax: today?.precipitationProbability ?? 0,
    },
    hourly,
    daily,
  };
}

export async function fetchCitySummaries(cities: SavedCity[]): Promise<Record<string, CitySummary>> {
  if (cities.length === 0) return {};

  const lats = cities.map((c) => c.latitude.toFixed(4)).join(',');
  const lons = cities.map((c) => c.longitude.toFixed(4)).join(',');

  const params = new URLSearchParams({
    latitude: lats,
    longitude: lons,
    current: 'temperature_2m,weather_code,is_day',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: '1',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) return {};

  const json = await res.json();
  const list = Array.isArray(json) ? json : [json];

  const out: Record<string, CitySummary> = {};
  cities.forEach((city, idx) => {
    const item = list[idx];
    if (!item || !item.current) return;
    out[city.id] = {
      cityId: city.id,
      tempC: item.current.temperature_2m,
      weatherCode: item.current.weather_code,
      isDay: Boolean(item.current.is_day),
      highC: item.daily?.temperature_2m_max?.[0] ?? item.current.temperature_2m,
      lowC: item.daily?.temperature_2m_min?.[0] ?? item.current.temperature_2m,
    };
  });

  return out;
}

export async function searchCities(query: string): Promise<SavedCity[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'en',
    format: 'json',
  });

  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  if (!res.ok) return [];

  const data = await res.json();
  if (!Array.isArray(data.results)) return [];

  return data.results.map(
    (item: {
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
      timezone?: string;
    }) => ({
      id: getCityId(item.latitude, item.longitude),
      name: item.name,
      admin1: item.admin1,
      country: item.country || '',
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
    })
  );
}

export async function reverseLookupCity(latitude: number, longitude: number): Promise<SavedCity> {
  const fallback: SavedCity = {
    id: getCityId(latitude, longitude),
    name: 'Current Location',
    country: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    latitude,
    longitude,
  };

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    if (!res.ok) return fallback;
    const data = await res.json();
    const name = data.city || data.locality || data.principalSubdivision;
    if (!name) return fallback;
    return {
      id: getCityId(latitude, longitude),
      name,
      admin1: data.principalSubdivision || undefined,
      country: data.countryName || '',
      latitude,
      longitude,
    };
  } catch {
    return fallback;
  }
}
