const themes = [
  { id: 'classic', label: '기본 테마' },
  { id: 'hachiware', label: '하치와레' },
  { id: 'chiikawa', label: '치이카와' },
  { id: 'usagi', label: '우사기' },
  { id: 'friends', label: '셋이 함께' },
] as const;

export type Theme = typeof themes[number]['id'];
export const themeKey = 'set-lab-theme';

export function readTheme(value: string | null): Theme {
  return themes.find(theme => theme.id === value)?.id ?? 'friends';
}

export function ThemePicker({ theme, choose }: { theme: Theme; choose: (theme: Theme) => void }) {
  return <label className="theme-control">
    <span>테마</span>
    <select value={theme} onChange={event => choose(readTheme(event.currentTarget.value))}>
      {themes.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
    </select>
  </label>;
}
import { useEffect, useState } from 'react';
import meadow from './assets/wallpapers/meadow.png';
import grass from './assets/wallpapers/grass.png';
import singalong from './assets/wallpapers/singalong.png';
import nightSky from './assets/wallpapers/night-sky.png';
import apples from './assets/wallpapers/apples.png';

const wallpapers = [meadow, grass, singalong, nightSky, apples];
const wallpaperIntervalMs = 12_000;


export function ThemeWallpaper() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let interval: number | undefined;
    function syncRotation() {
      window.clearInterval(interval);
      if (!motion.matches) {
        interval = window.setInterval(() => setActive(current => (current + 1) % wallpapers.length), wallpaperIntervalMs);
      }
    }
    syncRotation();
    motion.addEventListener('change', syncRotation);
    return () => {
      window.clearInterval(interval);
      motion.removeEventListener('change', syncRotation);
    };
  }, []);

  return <div className="theme-wallpaper" aria-hidden="true">
    {wallpapers.map((src, index) => <img key={src} src={src} alt="" decoding="async" data-active={active === index} />)}
  </div>;
}
