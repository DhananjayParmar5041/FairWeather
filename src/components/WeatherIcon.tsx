import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import type { WeatherIconKind } from '../lib/weather';

interface WeatherIconProps {
  kind: WeatherIconKind;
  className?: string;
  strokeWidth?: number;
}

export function WeatherIcon({ kind, className = 'w-5 h-5', strokeWidth = 1.75 }: WeatherIconProps) {
  switch (kind) {
    case 'clear-day':
      return <Sun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'clear-night':
      return <Moon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'partly-cloudy-day':
      return <CloudSun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'partly-cloudy-night':
      return <CloudMoon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'cloudy':
      return <Cloud className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    default:
      return <CloudSun className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}
