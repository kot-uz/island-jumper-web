import type { AchievementStore } from './Achievement';
import { Skins } from './Skin';
import type { ScoreStore } from '../game/ScoreManager';

export type Language = 'en' | 'ru';

export interface GameSettings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  trajectory: boolean;
  language: Language;
}

/** Minimal key-value seam so tests can use an in-memory map. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const PREFIX = 'island_jumper.';
const KEY_BEST = 'best_score';
const KEY_SOUND = 'set_sound';
const KEY_MUSIC = 'set_music';
const KEY_VIBRATION = 'set_vibration';
const KEY_TRAJECTORY = 'set_trajectory';
const KEY_LANGUAGE = 'set_language';
const KEY_HINT_PREFIX = 'hint_';
const KEY_COINS = 'coins';
const KEY_OWNED_SKINS = 'owned_skins';
const KEY_SELECTED_SKIN = 'selected_skin';
const KEY_STAT_PREFIX = 'stat_';
const KEY_UNLOCKED_ACH = 'unlocked_achievements';

export function memoryStorage(): KeyValueStorage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

/** localStorage when available; falls back to memory (private mode, blocked storage). */
export function browserStorage(): KeyValueStorage {
  const mem = memoryStorage();
  return {
    getItem(k) {
      try {
        return window.localStorage.getItem(k) ?? mem.getItem(k);
      } catch {
        return mem.getItem(k);
      }
    },
    setItem(k, v) {
      mem.setItem(k, v);
      try {
        window.localStorage.setItem(k, v);
      } catch {
        /* storage unavailable - keep in memory only */
      }
    },
  };
}

export function defaultLanguage(): Language {
  const lang = typeof navigator !== 'undefined' ? navigator.language ?? '' : '';
  return lang.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export class SaveManager implements ScoreStore, AchievementStore {
  constructor(private readonly storage: KeyValueStorage) {}

  private getInt(key: string, def = 0): number {
    const v = this.storage.getItem(PREFIX + key);
    const n = v == null ? NaN : parseInt(v, 10);
    return Number.isFinite(n) ? n : def;
  }
  private setInt(key: string, v: number): void {
    this.storage.setItem(PREFIX + key, String(Math.trunc(v)));
  }
  private getBool(key: string, def: boolean): boolean {
    const v = this.storage.getItem(PREFIX + key);
    return v == null ? def : v === 'true';
  }
  private setBool(key: string, v: boolean): void {
    this.storage.setItem(PREFIX + key, String(v));
  }
  private getString(key: string): string | null {
    return this.storage.getItem(PREFIX + key);
  }
  private setString(key: string, v: string): void {
    this.storage.setItem(PREFIX + key, v);
  }
  private getSet(key: string): Set<string> {
    const raw = this.getString(key);
    if (!raw) return new Set();
    try {
      const arr: unknown = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      return new Set();
    }
  }
  private setSet(key: string, s: Set<string>): void {
    this.setString(key, JSON.stringify([...s]));
  }

  getBestScore(): number {
    return this.getInt(KEY_BEST);
  }
  saveBestScore(score: number): void {
    this.setInt(KEY_BEST, score);
  }

  loadSettings(): GameSettings {
    const lang = this.getString(KEY_LANGUAGE);
    return {
      sound: this.getBool(KEY_SOUND, true),
      music: this.getBool(KEY_MUSIC, true),
      vibration: this.getBool(KEY_VIBRATION, true),
      trajectory: this.getBool(KEY_TRAJECTORY, true),
      language: lang === 'ru' || lang === 'en' ? lang : defaultLanguage(),
    };
  }

  saveSettings(s: GameSettings): void {
    this.setBool(KEY_SOUND, s.sound);
    this.setBool(KEY_MUSIC, s.music);
    this.setBool(KEY_VIBRATION, s.vibration);
    this.setBool(KEY_TRAJECTORY, s.trajectory);
    this.setString(KEY_LANGUAGE, s.language);
  }

  isHintSeen(id: string): boolean {
    return this.getBool(KEY_HINT_PREFIX + id, false);
  }
  markHintSeen(id: string): void {
    this.setBool(KEY_HINT_PREFIX + id, true);
  }

  getCoins(): number {
    return this.getInt(KEY_COINS);
  }
  addCoins(delta: number): void {
    this.setInt(KEY_COINS, Math.max(0, this.getCoins() + delta));
  }

  getOwnedSkins(): Set<string> {
    const set = this.getSet(KEY_OWNED_SKINS);
    set.add(Skins.DEFAULT.id);
    return set;
  }
  addOwnedSkin(id: string): void {
    const set = this.getOwnedSkins();
    set.add(id);
    this.setSet(KEY_OWNED_SKINS, set);
  }
  getSelectedSkin(): string {
    return this.getString(KEY_SELECTED_SKIN) ?? Skins.DEFAULT.id;
  }
  setSelectedSkin(id: string): void {
    this.setString(KEY_SELECTED_SKIN, id);
  }

  getStat(key: string): number {
    return this.getInt(KEY_STAT_PREFIX + key);
  }
  setStat(key: string, value: number): void {
    this.setInt(KEY_STAT_PREFIX + key, value);
  }
  getUnlocked(): ReadonlySet<string> {
    return this.getSet(KEY_UNLOCKED_ACH);
  }
  markUnlocked(id: string): void {
    const set = this.getSet(KEY_UNLOCKED_ACH);
    set.add(id);
    this.setSet(KEY_UNLOCKED_ACH, set);
  }
}
