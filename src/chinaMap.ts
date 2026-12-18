export type Coordinate = { latitude: number; longitude: number };

const PI = Math.PI;
const A = 6378245;
const EE = 0.00669342162296594323;

const MAINLAND: [number, number][] = [
  [73.6, 39.4], [74.9, 37], [78.9, 34.3], [81, 30], [88.7, 27.9],
  [97.1, 28.2], [98.7, 27.5], [97.7, 23.9], [100.1, 21.5], [101, 21.2],
  [103, 22.7], [105.3, 23.2], [106.7, 22.9], [107, 21.5], [109, 21.4],
  [110, 20.2], [110.6, 20.3], [111, 21.5], [113, 22], [114.2, 22.5],
  [116.5, 23.3], [118.7, 24.5], [120.2, 27], [121.8, 29.7], [122, 30.7],
  [121.5, 31.4], [120, 33], [119, 35.3], [120.4, 36], [122.5, 37.4],
  [121, 38.8], [124, 39.8], [126, 40.8], [129.7, 42.3], [131.3, 43.4],
  [133, 45], [134.7, 48.3], [130.8, 48.8], [127.5, 49.8], [125, 53],
  [121, 53.3], [119, 52.5], [117, 49.8], [115.5, 47.9], [117, 46.6],
  [116, 45], [110, 44], [106, 42], [100, 42.7], [96, 42.8],
  [90.9, 45.2], [87.8, 49.2], [85.5, 47], [82, 45], [80.5, 43], [76, 41],
];

function insidePolygon(latitude: number, longitude: number): boolean {
  let inside = false;
  for (let i = 0, j = MAINLAND.length - 1; i < MAINLAND.length; j = i++) {
    const [xi, yi] = MAINLAND[i], [xj, yj] = MAINLAND[j];
    if ((yi > latitude) !== (yj > latitude) &&
        longitude < (xj - xi) * (latitude - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function isInChina({ latitude, longitude }: Coordinate): boolean {
  if (longitude < 72.004 || longitude > 137.8347 || latitude < 0.8293 || latitude > 55.8271) return false;
  const hongKong = longitude >= 113.83 && longitude <= 114.42 && latitude >= 22.15 && latitude <= 22.57;
  const macau = longitude >= 113.5 && longitude <= 113.65 && latitude >= 22.07 && latitude <= 22.22;
  if (hongKong || macau) return false;
  const hainan = longitude >= 108.55 && longitude <= 111.1 && latitude >= 18.1 && latitude <= 20.1;
  return hainan || insidePolygon(latitude, longitude);
}

function transformLatitude(x: number, y: number): number {
  let result = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  result += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
  result += (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3;
  result += (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
  return result;
}

function transformLongitude(x: number, y: number): number {
  let result = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  result += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
  result += (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3;
  result += (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
  return result;
}

export function toMapCoordinate(point: Coordinate): Coordinate {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) || !isInChina(point)) return point;
  const radLat = point.latitude / 180 * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  const dLat = transformLatitude(point.longitude - 105, point.latitude - 35) * 180 /
    ((A * (1 - EE)) / (magic * sqrtMagic) * PI);
  const dLon = transformLongitude(point.longitude - 105, point.latitude - 35) * 180 /
    (A / sqrtMagic * Math.cos(radLat) * PI);
  return { latitude: point.latitude + dLat, longitude: point.longitude + dLon };
}
