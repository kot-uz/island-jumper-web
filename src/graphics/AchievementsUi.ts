import { achievementDesc, achievementTitle, type AppStrings } from '../data/AppStrings';
import { Achievements, type Achievement } from '../data/Achievement';
import { Constants } from '../util/Constants';
import { css } from '../util/color';
import { boldFont } from './font';
import { IconFont, MaterialIcons } from './IconFont';
import { Rect, dimScreen, roundRect, uiColumnWidth } from './Rect';

export const ACH_HIT_NONE = -2;
export const ACH_HIT_CLOSE = -1;

/** Trophy button (right of the shop) + read-only achievements list. */
export class AchievementsUi {
  inset = { top: 0, left: 0 };

  private btnCx(): number {
    return this.inset.left + Constants.SETTINGS_GEAR_MARGIN + Constants.SETTINGS_GEAR_RADIUS * 5 + 48;
  }
  private btnCy(): number {
    return this.inset.top + Constants.SETTINGS_GEAR_MARGIN + Constants.SETTINGS_GEAR_RADIUS;
  }

  hitButton(x: number, y: number): boolean {
    const dx = x - this.btnCx();
    const dy = y - this.btnCy();
    const r = Constants.SETTINGS_GEAR_RADIUS * 1.3;
    return dx * dx + dy * dy <= r * r;
  }

  drawButton(ctx: CanvasRenderingContext2D, icons: IconFont): void {
    const cx = this.btnCx();
    const cy = this.btnCy();
    const r = Constants.SETTINGS_GEAR_RADIUS;
    ctx.fillStyle = css(0xcc202833);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    if (icons.isAvailable) {
      icons.draw(ctx, MaterialIcons.TROPHY, cx, cy, r * 1.45, 0xffffd54f);
      return;
    }
    ctx.fillStyle = css(0xffffd54f);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.4, cy - r * 0.2);
    ctx.ellipse(cx, cy - r * 0.2, r * 0.4, r * 0.3, 0, Math.PI, 0, true);
    ctx.fill();
    ctx.fillRect(cx - r * 0.08, cy + r * 0.05, r * 0.16, r * 0.25);
    ctx.fillRect(cx - r * 0.28, cy + r * 0.3, r * 0.56, r * 0.12);
  }

  private panelRect(w: number, h: number): Rect {
    const pw = uiColumnWidth(w) * 0.92;
    const ph = Math.min(
      Constants.SHOP_TITLE_SIZE * 1.7 + Achievements.length * Constants.ACHIEVEMENT_ROW_HEIGHT + Constants.SHOP_TEXT_SIZE * 2.4,
      h * 0.94,
    );
    const left = (w - pw) * 0.5;
    const top = (h - ph) * 0.5;
    return new Rect(left, top, left + pw, top + ph);
  }

  private rowRect(panel: Rect, i: number): Rect {
    const y = panel.top + Constants.SHOP_TITLE_SIZE * 1.7 + i * Constants.ACHIEVEMENT_ROW_HEIGHT;
    return new Rect(panel.left + 28, y, panel.right - 28, y + Constants.ACHIEVEMENT_ROW_HEIGHT);
  }

  private closeRect(panel: Rect): Rect {
    const cw = panel.width * 0.45;
    const left = panel.centerX - cw * 0.5;
    const top = panel.bottom - Constants.SHOP_TEXT_SIZE * 2.0;
    return new Rect(left, top, left + cw, top + Constants.SHOP_TEXT_SIZE * 1.5);
  }

  hitPanel(x: number, y: number, w: number, h: number): number {
    return this.closeRect(this.panelRect(w, h)).contains(x, y) ? ACH_HIT_CLOSE : ACH_HIT_NONE;
  }

  drawPanel(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    strings: AppStrings,
    progress: (a: Achievement) => number,
    unlocked: (a: Achievement) => boolean,
  ): void {
    dimScreen(ctx, w, h);
    const panel = this.panelRect(w, h);
    ctx.fillStyle = css(0xf21e2630);
    roundRect(ctx, panel, 32);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = boldFont(Constants.SHOP_TITLE_SIZE);
    ctx.fillText(strings.achievements, panel.centerX, panel.top + Constants.SHOP_TITLE_SIZE * 1.15);

    Achievements.forEach((a, i) => drawRow(ctx, this.rowRect(panel, i), a, progress(a), unlocked(a), strings));

    const cr = this.closeRect(panel);
    ctx.fillStyle = css(0xff3a4654);
    roundRect(ctx, cr, 22);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = boldFont(Constants.SHOP_TEXT_SIZE);
    ctx.fillText(strings.close, cr.centerX, cr.centerY + Constants.SHOP_TEXT_SIZE * 0.35);
  }
}

function drawRow(ctx: CanvasRenderingContext2D, row: Rect, a: Achievement, progress: number, unlocked: boolean, s: AppStrings): void {
  const titleSize = Constants.ACHIEVEMENT_TITLE_SIZE;
  const descSize = Constants.ACHIEVEMENT_DESC_SIZE;
  ctx.textAlign = 'left';
  ctx.font = boldFont(titleSize);
  ctx.fillStyle = css(unlocked ? 0xffffd54f : 0xffffffff);
  ctx.fillText(achievementTitle(s, a.id), row.left, row.top + titleSize * 1.1);
  ctx.font = boldFont(descSize);
  ctx.fillStyle = css(0xffb0b8c0);
  ctx.fillText(achievementDesc(s, a.id), row.left, row.top + titleSize * 1.1 + descSize * 1.2);

  ctx.textAlign = 'right';
  ctx.font = boldFont(titleSize);
  if (unlocked) {
    ctx.fillStyle = css(0xff8bc34a);
    ctx.fillText('✓', row.right, row.centerY + titleSize * 0.35);
  } else {
    ctx.fillStyle = css(0xff90a0b0);
    ctx.fillText(`${Math.min(progress, a.target)}/${a.target}`, row.right, row.centerY + titleSize * 0.35);
  }
}
