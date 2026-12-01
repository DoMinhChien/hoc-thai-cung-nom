import { describe, expect, it } from 'vitest';
import { resolve } from './router';

describe('router giữ URL hash của gốc', () => {
  it('trang chính', () => {
    expect(resolve('')).toBeNull();
    expect(resolve('#home')).toBeNull();
    expect(resolve('#khong-co')).toBeNull(); // id lạ → Trang chính như gốc
  });

  it('màn cố định → đợt làm', () => {
    expect(resolve('#chuyen-sau-1')).toMatchObject({ wave: 'M14.1' });
    expect(resolve('#luyen-nghe')).toMatchObject({ wave: 'M14.5' });
    expect(resolve('#the-gioi')).toMatchObject({ wave: 'M14.7' });
    expect(resolve('#chang-bkk')).toMatchObject({ wave: 'M14.7' });
    expect(resolve('#mon-kaprao')).toMatchObject({ wave: 'M14.7' });
    expect(resolve('#hoi-thoai-ai')).toMatchObject({ wave: 'M14.8' });
    expect(resolve('#kho-tu-tom-tat')).toMatchObject({ wave: 'M14.6' });
  });

  it('bài học + hậu tố', () => {
    expect(resolve('#lt')).toMatchObject({ wave: 'M14.1', title: 'Loại từ' });
    expect(resolve('#jk-dich')).toMatchObject({ wave: 'M14.3' });
    expect(resolve('#lt-cap')).toMatchObject({ wave: 'M14.4' });
    expect(resolve('#cs2-all-mix')).toMatchObject({ wave: 'M14.3' });
  });
});
