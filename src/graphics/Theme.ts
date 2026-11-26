import type { Argb } from '../util/color';
import { levelIndexForScore } from './ParallaxBackground';

export interface Theme {
  readonly name: string;
  readonly skyColorTop: Argb;
  readonly skyColorBottom: Argb;
  readonly platformColor: Argb;
  readonly platformTopColor: Argb;
  readonly textColor: Argb;
}

/** Four visual levels by score: [0,50), [50,100), [100,150), [150,∞) - match parallax bg1…bg4. */
const THEMES: readonly Theme[] = [
  { name: 'Egypt', skyColorTop: 0xff4a90d9, skyColorBottom: 0xffe8c080, platformColor: 0xffc2956b, platformTopColor: 0xffd2b48c, textColor: 0xffffffff },
  { name: 'Turkey', skyColorTop: 0xff6b9fd2, skyColorBottom: 0xffffb87a, platformColor: 0xff5c6b7a, platformTopColor: 0xff7ba3b8, textColor: 0xffffffff },
  { name: 'Italy', skyColorTop: 0xff7ec8e3, skyColorBottom: 0xffb8e0f0, platformColor: 0xff9d6b4a, platformTopColor: 0xff5a8f3c, textColor: 0xffffffff },
  { name: 'Reserve', skyColorTop: 0xff4a3d6b, skyColorBottom: 0xff8b7cb8, platformColor: 0xff4a4a5c, platformTopColor: 0xff6b8e9e, textColor: 0xffffffff },
];

export class ThemeManager {
  currentTheme: Theme = THEMES[0];

  updateForScore(score: number): void {
    this.currentTheme = THEMES[Math.min(levelIndexForScore(score), THEMES.length - 1)];
  }

  resetTheme(): void {
    this.currentTheme = THEMES[0];
  }
}
