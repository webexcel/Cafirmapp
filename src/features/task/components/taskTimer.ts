import { useEffect, useState } from 'react';

export type TimerState = 'not_started' | 'running' | 'paused' | 'done';
export interface TaskTimer {
  state: TimerState;
  started_at: string | null;
  my_started_at: string | null;
  my_seconds: number;
  team_seconds: number;
  running_names: string[];
}

// Re-render every second while a timer is running
export const useTicker = (active: boolean) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
};

// Seconds worked, counting the running stretch up to "now"
export const liveSeconds = (timer: TaskTimer | undefined, fetchedAt: number, now: number) => {
  if (!timer) return 0;
  return timer.my_seconds + (timer.state === 'running' ? Math.max(0, Math.floor((now - fetchedAt) / 1000)) : 0);
};

export const hhmmss = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

export const shortDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
};

export const clockTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '';
