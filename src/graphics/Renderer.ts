import type { AppStrings } from '../data/AppStrings';
import { Constants } from '../util/Constants';
import { css, type Argb } from '../util/color';
import { clamp } from '../util/math';
import { boldFont } from './font';
import type { Theme } from './Theme';

/** HUD and full-screen overlays (text with drop shadow, centred). */
export class Renderer {
  private text(
    ctx: CanvasRenderingContext2D,
    s: string,
    x: number,
    y: number,
    size: number,
    color: Argb,
    shadowAlpha: number,
    shadowOffset: number,
    alpha = 1,
  ): void {
    ctx.font = boldFont(size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (shadowAlpha > 0) {
      ctx.globalAlpha = alpha * shadowAlpha;
      ctx.fillStyle = '#000';
      ctx.fillText(s, x + shadowOffset, y + shadowOffset);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = css(color);
    ctx.fillText(s, x, y);
    ctx.globalAlpha = 1;
  }

  drawLevelUp(ctx: CanvasRenderingContext2D, theme: Theme, strings: AppStrings, w: number, h: number, remaining: number, duration: number): void {
    if (remaining <= 0) return;
    const a = clamp(remaining / duration, 0, 1);
    this.text(ctx, strings.levelUp, w * 0.5, h * 0.22, Constants.LEVEL_UP_TEXT_SIZE, theme.textColor, 0.75, 4, a);
  }

  drawPerfect(ctx: CanvasRenderingContext2D, combo: number, strings: AppStrings, w: number, h: number, remaining: number, duration: number): void {
    if (remaining <= 0) return;
    const a = clamp(remaining / duration, 0, 1);
    this.text(ctx, `${strings.perfect} ×${combo}`, w * 0.5, h * 0.3, Constants.PERFECT_TEXT_SIZE, 0xffffd700, 0.75, 4, a);
  }

  drawCombo(ctx: CanvasRenderingContext2D, combo: number, w: number, h: number): void {
    if (combo <= 0) return;
    this.text(ctx, `×${combo}`, hudSideX(w, 0.15), h * Constants.HUD_SCORE_Y_FRACTION, Constants.COMBO_HUD_TEXT_SIZE, 0xffffd700, 0.5, 2);
  }

  /** Onboarding hint: fade in over the first 15%, hold, fade out over the last 30%. */
  drawHint(ctx: CanvasRenderingContext2D, s: string, w: number, h: number, remaining: number, duration: number, belowStart = false): void {
    if (remaining <= 0) return;
    const t = clamp(remaining / duration, 0, 1);
    const fade = clamp(t > 0.85 ? (1 - t) / 0.15 : t < 0.3 ? t / 0.3 : 1, 0, 1);
    this.text(ctx, s, w * 0.5, belowStart ? h * 0.38 + 190 : h * 0.44, Constants.HINT_TEXT_SIZE, 0xffffffff, 0.82, 3, fade);
  }

  drawCoins(ctx: CanvasRenderingContext2D, coins: number, w: number, h: number): void {
    this.text(ctx, `◉ ${coins}`, hudSideX(w, 0.85), h * Constants.HUD_SCORE_Y_FRACTION, Constants.SHOP_COIN_HUD_SIZE, 0xffffd54f, 0.5, 2);
  }

  drawAchievementBanner(ctx: CanvasRenderingContext2D, s: string, w: number, h: number, remaining: number, duration: number): void {
    if (remaining <= 0) return;
    const t = clamp(remaining / duration, 0, 1);
    const fade = clamp(t > 0.85 ? (1 - t) / 0.15 : t < 0.25 ? t / 0.25 : 1, 0, 1);
    this.text(ctx, s, w * 0.5, h * 0.17, Constants.ACHIEVEMENT_BANNER_SIZE, 0xffffd54f, 0.82, 3, fade);
  }

  drawHud(ctx: CanvasRenderingContext2D, score: number, theme: Theme, strings: AppStrings, w: number, h: number): void {
    this.text(ctx, `${strings.score}: ${score}`, w * 0.5, h * Constants.HUD_SCORE_Y_FRACTION, Constants.HUD_TEXT_SIZE, theme.textColor, 0.5, 3);
  }

  drawStartScreen(ctx: CanvasRenderingContext2D, theme: Theme, strings: AppStrings, elapsed: number, w: number, h: number): void {
    const cx = w * 0.5;
    const titleY = h * 0.38;
    this.text(ctx, 'Island Jumper', cx, titleY, Constants.TITLE_TEXT_SIZE, theme.textColor, 0.565, 4);
    const a = clamp(Math.sin(elapsed * 4) * 0.3 + 0.7, 0, 1);
    this.text(ctx, strings.tapToStart, cx, titleY + 100, Constants.SUBTITLE_TEXT_SIZE, theme.textColor, 0.6, 3, a);
  }

  drawGameOver(
    ctx: CanvasRenderingContext2D,
    theme: Theme,
    strings: AppStrings,
    score: number,
    best: number,
    elapsed: number,
    w: number,
    h: number,
    isNewBest: boolean,
  ): void {
    ctx.fillStyle = 'rgba(0,0,0,0.588)';
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5;
    let y = h * 0.28;
    this.text(ctx, strings.gameOver, cx, y, Constants.GAME_OVER_TITLE_SIZE, theme.textColor, 0.75, 4);
    y += 90;
    this.text(ctx, `${strings.score}: ${score}`, cx, y, Constants.GAME_OVER_LINE_SIZE, theme.textColor, 0.75, 3);
    y += 56;
    this.text(ctx, `${strings.best}: ${best}`, cx, y, Constants.GAME_OVER_LINE_SIZE, theme.textColor, 0.75, 3);
    if (isNewBest) {
      y += 64;
      this.text(ctx, strings.newBest, cx, y, Constants.GAME_OVER_LINE_SIZE, 0xffffd700, 0, 0);
    }
    const a = clamp(Math.sin(elapsed * 4) * 0.3 + 0.7, 0, 1);
    this.text(ctx, strings.tapToRestart, cx, h * 0.72, Constants.SUBTITLE_TEXT_SIZE, theme.textColor, 0.6, 3, a);
  }
}

/**
 * Side HUD items sit at a fraction of the width on phones; on wide screens they stay within a
 * phone-width column around the centre so the HUD doesn't scatter to the far edges.
 */
function hudSideX(w: number, fraction: number): number {
  const column = Math.min(w, 1080);
  return w * 0.5 + (fraction - 0.5) * column;
}
