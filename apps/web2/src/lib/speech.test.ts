import { describe, expect, it } from 'vitest';
import { bestVoice, goodVoice, voiceScore } from './speech';

describe('xếp hạng giọng Thái (y gốc)', () => {
  it('chất lượng cao > tên quen > online > khác', () => {
    expect(voiceScore('Kanya (Nâng cao)')).toBe(3);
    expect(voiceScore('Microsoft Premwadee Online (Natural) - Thai (Thailand)')).toBe(3);
    expect(voiceScore('Kanya')).toBe(2);
    expect(voiceScore('Google ไทย')).toBe(2);
    expect(voiceScore('Some Online voice')).toBe(1);
    expect(voiceScore('Microsoft Pattara')).toBe(0);
  });

  it('chọn giọng tốt nhất, ⭐ chỉ cho giọng chất lượng cao', () => {
    const vs = [
      { name: 'Microsoft Pattara' },
      { name: 'Google ไทย' },
      { name: 'Kanya (Enhanced)' },
    ];
    expect(bestVoice(vs)?.name).toBe('Kanya (Enhanced)');
    expect(bestVoice([])).toBeNull();
    expect(goodVoice('Kanya (Enhanced)')).toBe(true);
    expect(goodVoice('Google ไทย')).toBe(false);
  });
});
