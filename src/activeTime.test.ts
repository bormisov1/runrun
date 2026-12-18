import assert from 'node:assert/strict';
import test from 'node:test';
import { activeDurationMs, advanceActiveTime, createActiveTime, isAutoPaused } from './activeTime';
import { appendPoint, cropRun, Run, stats } from './run';

const settings = { speedThreshold: 1, minDurationMs: 10_000 };

test('active time excludes sustained slow intervals and resumes on movement', () => {
  let timing = createActiveTime(settings, 0);
  timing = advanceActiveTime(timing, 10_000, 3);
  timing = advanceActiveTime(timing, 15_000, 0.2);
  assert.equal(activeDurationMs(timing, 0, 15_000), 15_000);
  assert.equal(isAutoPaused(timing, 24_999), false);
  assert.equal(isAutoPaused(timing, 25_000), true);
  assert.equal(activeDurationMs(timing, 0, 40_000), 25_000);
  timing = advanceActiveTime(timing, 40_000, 0.1);
  timing = advanceActiveTime(timing, 45_000, 2);
  assert.equal(isAutoPaused(timing, 45_000), false);
  assert.deepEqual(timing.pauses, [{ start: 25_000, end: 45_000 }]);
  timing = advanceActiveTime(timing, 55_000, 2);
  assert.equal(activeDurationMs(timing, 0, 55_000), 35_000);
});

test('short slows and stale fixes do not pause active time', () => {
  let timing = createActiveTime(settings, 0);
  timing = advanceActiveTime(timing, 10_000, 3);
  timing = advanceActiveTime(timing, 13_000, 0);
  timing = advanceActiveTime(timing, 18_000, 2);
  assert.equal(timing.pauses.length, 0);
  assert.equal(activeDurationMs(timing, 0, 18_000), 18_000);
  assert.equal(advanceActiveTime(timing, 17_000, 0), timing);
});

test('cropped run statistics preserve the original paused intervals', () => {
  let timing = createActiveTime(settings, 0);
  timing = advanceActiveTime(timing, 10_000, 3);
  timing = advanceActiveTime(timing, 15_000, 0);
  timing = advanceActiveTime(timing, 40_000, 0);
  timing = advanceActiveTime(timing, 45_000, 2);
  const run: Run = { id: 'paused', startedAt: 0, endedAt: 55_000, points: [], activeTime: timing };
  assert.equal(stats(run).seconds, 35);
  assert.equal(stats(cropRun(run, 10_000, 45_000)).seconds, 15);
});

test('stationary GPS drift advances auto-pause without adding route distance', () => {
  const fix = (longitude: number, timestamp: number, speed: number) => ({
    latitude: 13, longitude, altitude: 0, timestamp, accuracy: 8, speed,
  });
  let run: Run = { id: 'drift', startedAt: 0, points: [], activeTime: createActiveTime(settings, 0) };
  run = appendPoint(run, fix(100, 1000, 3));
  run = appendPoint(run, fix(100.00002, 15_000, 0));
  run = appendPoint(run, fix(99.99998, 40_000, 0));
  assert.equal(run.points.length, 1);
  assert.equal(isAutoPaused(run.activeTime, 40_000), true);
  run = appendPoint(run, fix(100.00009, 45_000, 2));
  assert.deepEqual(run.activeTime?.pauses, [{ start: 25_000, end: 45_000 }]);
  assert.equal(stats({ ...run, endedAt: 55_000 }).seconds, 35);
});
