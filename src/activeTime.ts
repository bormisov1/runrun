export type ActiveTimeSettings = {
  speedThreshold: number;
  minDurationMs: number;
};

export type PauseInterval = { start: number; end: number };
export type ActiveTime = {
  settings: ActiveTimeSettings;
  lastTimestamp: number;
  slowSince: number | null;
  pausedAt: number | null;
  pauses: PauseInterval[];
};

export const DEFAULT_ACTIVE_TIME_SETTINGS: ActiveTimeSettings = {
  speedThreshold: 1,
  minDurationMs: 10_000,
};

export function normalizeActiveTimeSettings(settings: Partial<ActiveTimeSettings> | null | undefined): ActiveTimeSettings {
  const speedThreshold = settings?.speedThreshold;
  const minDurationMs = settings?.minDurationMs;
  return {
    speedThreshold: Number.isFinite(speedThreshold) ? Math.max(0, Math.min(20, speedThreshold!)) : DEFAULT_ACTIVE_TIME_SETTINGS.speedThreshold,
    minDurationMs: Number.isFinite(minDurationMs) ? Math.max(1000, Math.min(300_000, minDurationMs!)) : DEFAULT_ACTIVE_TIME_SETTINGS.minDurationMs,
  };
}

export function createActiveTime(settings: ActiveTimeSettings, timestamp: number): ActiveTime {
  return { settings: normalizeActiveTimeSettings(settings), lastTimestamp: timestamp, slowSince: null, pausedAt: null, pauses: [] };
}

export function advanceActiveTime(state: ActiveTime, timestamp: number, speed: number): ActiveTime {
  if (!Number.isFinite(timestamp) || timestamp <= state.lastTimestamp) return state;
  const moving = Number.isFinite(speed) && speed >= state.settings.speedThreshold;
  if (moving) {
    let pauseStart = state.pausedAt;
    if (pauseStart == null && state.slowSince != null) {
      const candidate = state.slowSince + state.settings.minDurationMs;
      if (timestamp > candidate) pauseStart = candidate;
    }
    const pauses = pauseStart != null && timestamp > pauseStart
      ? [...state.pauses, { start: pauseStart, end: timestamp }]
      : state.pauses;
    return { ...state, lastTimestamp: timestamp, slowSince: null, pausedAt: null, pauses };
  }
  if (state.pausedAt != null) return { ...state, lastTimestamp: timestamp };
  const slowSince = state.slowSince ?? timestamp;
  const pauseStart = slowSince + state.settings.minDurationMs;
  return { ...state, lastTimestamp: timestamp, slowSince,
    pausedAt: timestamp >= pauseStart ? pauseStart : null };
}

export function activeDurationMs(state: ActiveTime, startedAt: number, at: number): number {
  if (!Number.isFinite(startedAt) || !Number.isFinite(at) || at <= startedAt) return 0;
  let excluded = 0;
  for (const pause of state.pauses) {
    excluded += Math.max(0, Math.min(at, pause.end) - Math.max(startedAt, pause.start));
  }
  let currentPause = state.pausedAt;
  if (currentPause == null && state.slowSince != null)
    currentPause = state.slowSince + state.settings.minDurationMs;
  if (currentPause != null)
    excluded += Math.max(0, at - Math.max(startedAt, currentPause));
  return Math.max(0, at - startedAt - excluded);
}

export function isAutoPaused(state: ActiveTime | undefined, at: number): boolean {
  if (!state) return false;
  return state.pausedAt != null ||
    (state.slowSince != null && at >= state.slowSince + state.settings.minDurationMs);
}
