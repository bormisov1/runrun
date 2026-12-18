import assert from 'node:assert/strict';
import test from 'node:test';
import { isInChina, toMapCoordinate } from './chinaMap';

const rounded = (point: { latitude: number; longitude: number }) => ({
  latitude: Number(point.latitude.toFixed(6)),
  longitude: Number(point.longitude.toFixed(6)),
});

test('GPS coordinates convert to the GCJ-02 coordinates used by Apple Maps in China', () => {
  assert.deepEqual(rounded(toMapCoordinate({ latitude: 39.907359, longitude: 116.391263 })),
    { latitude: 39.908760, longitude: 116.397504 });
  assert.deepEqual(rounded(toMapCoordinate({ latitude: 31.241946, longitude: 121.495260 })),
    { latitude: 31.239947, longitude: 121.499709 });
  assert.deepEqual(rounded(toMapCoordinate({ latitude: 23.109015, longitude: 113.319148 })),
    { latitude: 23.106404, longitude: 113.324558 });
});

test('coordinates outside the China map region remain unchanged', () => {
  const bangkok = { latitude: 13.7563, longitude: 100.5018 };
  const london = { latitude: 51.5074, longitude: -0.1278 };
  const hongKong = { latitude: 22.3193, longitude: 114.1694 };
  assert.equal(isInChina(bangkok), false);
  assert.equal(toMapCoordinate(bangkok), bangkok);
  assert.equal(toMapCoordinate(london), london);
  assert.equal(toMapCoordinate(hongKong), hongKong);
});
