/**
 * `pnpm v2:extract` — rút dữ liệu bản học viên → `content-v2/` (M14.0, spec V2 §1, §3).
 *
 *   pnpm v2:extract [--input sources/ban-hoc-vien/index.html] [--out content-v2] [--sync-css]
 *
 * `--sync-css`: chép CSS gốc (mã, không phải nội dung) sang `apps/web2/src/styles/goc.css`.
 *
 * - Mỗi hằng một file `content-v2/<TÊN>.json`, kèm `manifest.json` (hash file gốc, số phần tử).
 * - Kiểm tra schema Zod (`apps/web2/src/data/schema.ts`): sai dạng, thiếu hằng, hoặc gốc có hằng
 *   dữ liệu mới chưa khai báo → exit 1 (để biết khi học viên cập nhật bản gốc).
 * - `content-v2/` **chưa commit** — owner quyết (repo đang public).
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  V2_CODE_CONSTANTS,
  V2_NAMES,
  V2_SCHEMAS,
  type V2Name,
} from '../../apps/web2/src/data/schema.ts';
import { extract, sizeOf } from './extract-core.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export interface ValidateReport {
  errors: string[];
  warnings: string[];
}

export function validate(constants: Map<string, unknown>): ValidateReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const code = new Set<string>(V2_CODE_CONSTANTS);
  for (const name of V2_NAMES) {
    if (!constants.has(name)) {
      errors.push(`Thiếu hằng ${name} trong file gốc`);
      continue;
    }
    const r = V2_SCHEMAS[name].safeParse(constants.get(name));
    if (!r.success) {
      const first = r.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ');
      errors.push(`${name}: sai dạng — ${first}`);
    }
  }
  for (const name of constants.keys()) {
    if (!(V2_NAMES as string[]).includes(name) && !code.has(name))
      errors.push(
        `Hằng mới ${name} chưa khai báo trong schema V2 (thêm vào V2_SCHEMAS hoặc V2_CODE_CONSTANTS)`,
      );
  }
  return { errors, warnings };
}

function arg(name: string, def: string): string {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1]! : def;
}

function main(): void {
  const input = path.resolve(ROOT, arg('--input', 'sources/ban-hoc-vien/index.html'));
  const out = path.resolve(ROOT, arg('--out', 'content-v2'));
  let html: string;
  try {
    html = readFileSync(input, 'utf8');
  } catch {
    console.error(
      `✗ Không đọc được ${input} — owner đặt bản gốc vào sources/ban-hoc-vien/ (spec V2 §0).`,
    );
    process.exit(1);
  }
  const r = extract(html);
  const rep = validate(r.constants);
  if (rep.errors.length) {
    for (const e of rep.errors) console.error('✗ ' + e);
    process.exit(1);
  }

  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (f.endsWith('.json')) rmSync(path.join(out, f));
  const manifest: {
    source: { file: string; sha256: string; bytes: number; lines: number };
    constants: Record<string, { file: string; size: number }>;
    kept_in_code: string[];
  } = {
    source: { file: path.relative(ROOT, input).replaceAll('\\', '/'), ...r.source },
    constants: {},
    kept_in_code: r.skipped,
  };
  let bytes = 0;
  for (const name of V2_NAMES) {
    const v = r.constants.get(name as V2Name);
    const json = JSON.stringify(v, null, 1) + '\n';
    bytes += json.length;
    writeFileSync(path.join(out, `${name}.json`), json);
    manifest.constants[name] = { file: `${name}.json`, size: sizeOf(v) };
  }
  if (process.argv.includes('--sync-css')) {
    const cssOut = path.join(ROOT, 'apps/web2/src/styles/goc.css');
    writeFileSync(
      cssOut,
      `/* CSS bản học viên — chép nguyên văn bởi \`pnpm v2:extract --sync-css\` (sha256 nguồn ${r.source.sha256.slice(0, 12)}). Không sửa tay; chỉnh riêng ở v2.css. */\n` +
        r.css.trim() +
        '\n',
    );
    console.log(`✓ CSS gốc → ${path.relative(ROOT, cssOut)}`);
  }
  writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(
    `✓ ${V2_NAMES.length} hằng → ${path.relative(ROOT, out)}/ (${Math.round(bytes / 1024)} KB). ` +
      `Ở lại trong mã: ${r.skipped.join(', ')}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
