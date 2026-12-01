declare module 'virtual:v2-data' {
  import type { V2Data } from './data/schema';
  const data: Partial<V2Data>;
  export default data;
  export const manifest: {
    source?: { sha256: string; bytes: number; lines: number };
    constants?: Record<string, { file: string; size: number }>;
  } | null;
}
