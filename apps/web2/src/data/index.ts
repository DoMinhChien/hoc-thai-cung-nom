/**
 * Dữ liệu V2 (`content-v2/`, rút bởi `pnpm v2:extract`). Vite gói vào bản build qua module ảo
 * `virtual:v2-data` (vite.config.ts). Không có `content-v2/` (vd. CI khi owner chưa cho commit) →
 * `D` rỗng, `HAS_DATA = false`, app vẫn chạy phần khung và báo "chưa có dữ liệu".
 */
import raw, { manifest } from 'virtual:v2-data';
import type { V2Data } from './schema';

export const D: Partial<V2Data> = raw;
export const HAS_DATA = Object.keys(raw).length > 0;
export const MANIFEST = manifest;

/** Lấy hằng bắt buộc; thiếu dữ liệu → giá trị mặc định (để khung không vỡ). */
export function need<K extends keyof V2Data>(k: K, fallback: V2Data[K]): V2Data[K] {
  return (D[k] as V2Data[K] | undefined) ?? fallback;
}
