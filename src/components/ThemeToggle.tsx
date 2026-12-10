import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '../lib/theme';

const OPTIONS: { mode: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { mode: 'system', label: '시스템', Icon: Monitor },
  { mode: 'light', label: '라이트', Icon: Sun },
  { mode: 'dark', label: '다크', Icon: Moon },
];

export function ThemeToggle() {
  const [mode, setMode] = useTheme();
  return (
    <div className="seg wide theme-seg" role="group" aria-label="화면 테마">
      {OPTIONS.map(({ mode: m, label, Icon }) => (
        <button key={m} type="button" className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => setMode(m)}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
}
