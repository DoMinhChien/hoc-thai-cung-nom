/**
 * M14.0 — rút hằng dữ liệu từ bản của học viên (`sources/ban-hoc-vien/index.html`, spec V2 §3).
 *
 * Chỉ lấy hằng **cấp trên cùng** có giá trị là literal thuần (object / array / chuỗi / số / bool /
 * null, không gọi hàm, không tham chiếu biến) + các câu `Object.assign(TÊN, {literal})` ở cấp trên
 * cùng (vd. `MASC`). Phần có logic (VGAMES, LTL, PHR…) ở lại trong mã `apps/web2`.
 */
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';

export interface ExtractResult {
  /** Tên hằng → giá trị (đã gộp `Object.assign`). Thứ tự theo vị trí trong file gốc. */
  constants: Map<string, unknown>;
  /** Hằng cấp trên cùng không phải literal thuần (ở lại trong mã). */
  skipped: string[];
  /** CSS trong thẻ `<style>` đầu tiên. */
  css: string;
  /** Phần thân HTML trước `<script>` (khung `#view`, `#game`…). */
  bodyHtml: string;
  source: { sha256: string; bytes: number; lines: number };
}

function between(html: string, open: RegExp, close: string): { text: string; end: number } {
  const m = open.exec(html);
  if (!m) throw new Error(`Không thấy ${open} trong file gốc`);
  const start = m.index + m[0].length;
  const end = html.indexOf(close, start);
  if (end < 0) throw new Error(`Không thấy ${close} trong file gốc`);
  return { text: html.slice(start, end), end };
}

/** Literal thuần: không gọi hàm, không biến, không template có biểu thức, không spread. */
export function isPureLiteral(node: ts.Node): boolean {
  if (
    ts.isStringLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node) ||
    ts.isNumericLiteral(node)
  )
    return true;
  if (
    node.kind === ts.SyntaxKind.TrueKeyword ||
    node.kind === ts.SyntaxKind.FalseKeyword ||
    node.kind === ts.SyntaxKind.NullKeyword
  )
    return true;
  if (ts.isPrefixUnaryExpression(node))
    return (
      (node.operator === ts.SyntaxKind.MinusToken || node.operator === ts.SyntaxKind.PlusToken) &&
      ts.isNumericLiteral(node.operand)
    );
  if (ts.isParenthesizedExpression(node)) return isPureLiteral(node.expression);
  if (ts.isArrayLiteralExpression(node))
    return node.elements.every((e) => !ts.isOmittedExpression(e) && isPureLiteral(e));
  if (ts.isObjectLiteralExpression(node))
    return node.properties.every(
      (p) =>
        ts.isPropertyAssignment(p) &&
        (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) || ts.isNumericLiteral(p.name)) &&
        isPureLiteral(p.initializer),
    );
  return false;
}

function evalLiteral(text: string): unknown {
  // Literal thuần đã được kiểm ở isPureLiteral → đánh giá trong context rỗng, có giới hạn thời gian.
  return vm.runInNewContext(`(${text})`, Object.create(null), { timeout: 2000 });
}

export function extract(html: string): ExtractResult {
  const css = between(html, /<style>/, '</style>').text;
  const bodyStart = html.indexOf('<body>');
  const scriptOpen = html.indexOf('<script>', bodyStart);
  if (bodyStart < 0 || scriptOpen < 0) throw new Error('Không thấy <body> / <script>');
  const bodyHtml = html.slice(bodyStart + '<body>'.length, scriptOpen).trim();
  const js = between(html.slice(scriptOpen), /<script>/, '</script>').text;

  const sf = ts.createSourceFile('goc.js', js, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
  const constants = new Map<string, unknown>();
  const skipped: string[] = [];

  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt)) {
      const isConst = (stmt.declarationList.flags & ts.NodeFlags.Const) !== 0;
      for (const d of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue;
        const name = d.name.text;
        if (isConst && d.initializer && isPureLiteral(d.initializer)) {
          constants.set(name, evalLiteral(d.initializer.getText(sf)));
        } else if (isConst && /^[A-Z][A-Z0-9_]*$/.test(name)) {
          skipped.push(name);
        }
      }
    } else if (ts.isExpressionStatement(stmt) && ts.isCallExpression(stmt.expression)) {
      // Object.assign(NAME, {literal})
      const c = stmt.expression;
      const callee = c.expression.getText(sf);
      const [target, src] = c.arguments;
      if (
        callee === 'Object.assign' &&
        c.arguments.length === 2 &&
        target &&
        src &&
        ts.isIdentifier(target) &&
        constants.has(target.text) &&
        isPureLiteral(src)
      ) {
        const base = constants.get(target.text) as Record<string, unknown>;
        Object.assign(base, evalLiteral(src.getText(sf)) as Record<string, unknown>);
      }
    }
  }

  return {
    constants,
    skipped,
    css,
    bodyHtml,
    source: {
      sha256: createHash('sha256').update(html).digest('hex'),
      bytes: Buffer.byteLength(html),
      lines: html.split('\n').length,
    },
  };
}

/** Số phần tử để báo cáo (mảng: độ dài; object: số khoá; chuỗi: độ dài). */
export function sizeOf(v: unknown): number {
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === 'object') return Object.keys(v).length;
  if (typeof v === 'string') return v.length;
  return 1;
}
