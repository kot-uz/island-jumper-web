import { describe, expect, it } from 'vitest';
import { SaveManager, memoryStorage } from '../src/data/SaveManager';

describe('SaveManager', () => {
  it('defaults and round-trips settings', () => {
    const s = new SaveManager(memoryStorage());
    const st = s.loadSettings();
    expect(st.sound && st.music && st.vibration && st.trajectory).toBe(true);
    s.saveSettings({ ...st, music: false, language: 'ru' });
    expect(s.loadSettings().music).toBe(false);
    expect(s.loadSettings().language).toBe('ru');
  });
  it('coins never go negative', () => {
    const s = new SaveManager(memoryStorage());
    s.addCoins(5);
    s.addCoins(-10);
    expect(s.getCoins()).toBe(0);
  });
  it('default skin is always owned', () => {
    const s = new SaveManager(memoryStorage());
    expect(s.getOwnedSkins().has('classic')).toBe(true);
    s.addOwnedSkin('mint');
    expect([...s.getOwnedSkins()].sort()).toEqual(['classic', 'mint']);
    expect(s.getSelectedSkin()).toBe('classic');
  });
  it('hints are remembered', () => {
    const s = new SaveManager(memoryStorage());
    expect(s.isHintSeen('jump')).toBe(false);
    s.markHintSeen('jump');
    expect(s.isHintSeen('jump')).toBe(true);
  });
});
