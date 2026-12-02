import { describe, expect, it } from 'vitest';
import { extract } from './extract-core';
import { validate } from './extract';

const HTML = `<!doctype html><html><head><style>:root{--x:1}</style></head><body>
<div id="view"></div>
<script>
const A={"k":[1,-2,"x"],t:\`ok\`};
const B=[{a:true,b:null}];
const C=foo(1);
const D=[x=>x];
let E={};
const F={a:1};
Object.assign(F,{b:2});
function g(){const H={z:1};return H;}
</script></body></html>`;

describe('v2:extract', () => {
  it('chỉ lấy hằng cấp trên cùng là literal thuần, gộp Object.assign', () => {
    const r = extract(HTML);
    expect([...r.constants.keys()]).toEqual(['A', 'B', 'F']);
    expect(r.constants.get('A')).toEqual({ k: [1, -2, 'x'], t: 'ok' });
    expect(r.constants.get('F')).toEqual({ a: 1, b: 2 });
    expect(r.skipped).toEqual(['C', 'D']);
    expect(r.css).toContain('--x:1');
    expect(r.bodyHtml).toBe('<div id="view"></div>');
    expect(r.source.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('validate: báo thiếu hằng và hằng mới chưa khai báo', () => {
    const rep = validate(new Map([['LA_MOI', 1]]));
    expect(rep.errors.some((e) => e.includes('Thiếu hằng CS1'))).toBe(true);
    expect(rep.errors.some((e) => e.includes('Hằng mới LA_MOI'))).toBe(true);
  });
});
