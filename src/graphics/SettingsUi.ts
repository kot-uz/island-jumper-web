import type { AppStrings } from '../data/AppStrings';
import type { GameSettings } from '../data/SaveManager';
import { Constants } from '../util/Constants';
import { css } from '../util/color';
import { boldFont } from './font';
import { IconFont, MaterialIcons } from './IconFont';
import { Rect, dimScreen, roundRect, uiColumnWidth } from './Rect';
import type { Theme } from './Theme';

export type SettingsHit = 'none' | 'sound' | 'music' | 'vibration' | 'trajectory' | 'language' | 'close';
const ROWS: readonly SettingsHit[] = ['sound', 'music', 'vibration', 'trajectory', 'language'];

/** Gear button + modal settings panel; geometry is a pure function of screen size. */
export class SettingsUi {
  /** Top/left inset (safe area) added to the button row, logical units. */
  inset = { top: 0, left: 0 };

  private gearCx(): number {
    return this.inset.left + Constants.SETTINGS_GEAR_MARGIN + Constants.SETTINGS_GEAR_RADIUS;
  }
  private gearCy(): number {
    return this.inset.top + Constants.SETTINGS_GEAR_MARGIN + Constants.SETTINGS_GEAR_RADIUS;
  }

  hitGear(x: number, y: number): boolean {
    const dx = x - this.gearCx();
    const dy = y - this.gearCy();
    const r = Constants.SETTINGS_GEAR_RADIUS * 1.3;
    return dx * dx + dy * dy <= r * r;
  }

  private panelRect(w: number, h: number): Rect {
    const pw = uiColumnWidth(w) * 0.82;
    const ph = Constants.SETTINGS_TITLE_SIZE + ROWS.length * Constants.SETTINGS_ROW_HEIGHT + Constants.SETTINGS_ROW_HEIGHT * 1.6;
    const left = (w - pw) * 0.5;
    const top = (h - ph) * 0.5;
    return new Rect(left, top, left + pw, top + ph);
  }

  private rowRect(panel: Rect, i: number): Rect {
    const top = panel.top + Constants.SETTINGS_TITLE_SIZE + Constants.SETTINGS_ROW_HEIGHT * 0.6 + i * Constants.SETTINGS_ROW_HEIGHT;
    return new Rect(panel.left + 40, top, panel.right - 40, top + Constants.SETTINGS_ROW_HEIGHT * 0.82);
  }

  private closeRect(panel: Rect): Rect {
    const cw = panel.width * 0.5;
    const left = panel.centerX - cw * 0.5;
    const top = panel.bottom - Constants.SETTINGS_ROW_HEIGHT;
    return new Rect(left, top, left + cw, top + Constants.SETTINGS_ROW_HEIGHT * 0.7);
  }

  hitPanel(x: number, y: number, w: number, h: number): SettingsHit {
    const panel = this.panelRect(w, h);
    if (this.closeRect(panel).contains(x, y)) return 'close';
    for (let i = 0; i < ROWS.length; i++) if (this.rowRect(panel, i).contains(x, y)) return ROWS[i];
    return 'none';
  }

  /** Gear on menu screens; during a run it doubles as the pause button. */
  drawGear(ctx: CanvasRenderingContext2D, theme: Theme, icons: IconFont): void {
    const cx = this.gearCx();
    const cy = this.gearCy();
    const r = Constants.SETTINGS_GEAR_RADIUS;
    ctx.fillStyle = css(0xcc202833);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    if (icons.isAvailable) {
      icons.draw(ctx, MaterialIcons.SETTINGS, cx, cy, r * 1.6, theme.textColor);
      return;
    }
    // Fallback: hand-drawn gear.
    ctx.fillStyle = css(theme.textColor);
    const bodyR = r * 0.46;
    const toothW = r * 0.2;
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((k * Math.PI) / 4);
      ctx.beginPath();
      ctx.roundRect(-toothW * 0.5, -bodyR - r * 0.2, toothW, r * 0.3, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(0xcc202833);
    ctx.beginPath();
    ctx.arc(cx, cy, bodyR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPanel(ctx: CanvasRenderingContext2D, theme: Theme, settings: GameSettings, strings: AppStrings, w: number, h: number): void {
    dimScreen(ctx, w, h);
    const panel = this.panelRect(w, h);
    ctx.fillStyle = css(0xf21e2630);
    roundRect(ctx, panel, 32);
    ctx.fill();

    ctx.fillStyle = css(theme.textColor);
    ctx.textAlign = 'center';
    ctx.font = boldFont(Constants.SETTINGS_TITLE_SIZE);
    ctx.fillText(strings.settings, panel.centerX, panel.top + Constants.SETTINGS_TITLE_SIZE * 1.1);

    ROWS.forEach((hit, i) => {
      const rr = this.rowRect(panel, i);
      ctx.textAlign = 'left';
      ctx.font = boldFont(Constants.SETTINGS_PANEL_TEXT_SIZE);
      ctx.fillStyle = css(theme.textColor);
      ctx.fillText(rowLabel(hit, strings), rr.left, rr.centerY + Constants.SETTINGS_PANEL_TEXT_SIZE * 0.35);
      if (hit === 'language') drawLanguageBadge(ctx, rr, settings.language);
      else drawToggle(ctx, rr, isOn(settings, hit));
    });

    const cr = this.closeRect(panel);
    ctx.fillStyle = css(0xff3a4654);
    roundRect(ctx, cr, 24);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = css(theme.textColor);
    ctx.font = boldFont(Constants.SETTINGS_PANEL_TEXT_SIZE);
    ctx.fillText(strings.close, cr.centerX, cr.centerY + Constants.SETTINGS_PANEL_TEXT_SIZE * 0.35);
  }
}

function rowLabel(hit: SettingsHit, s: AppStrings): string {
  switch (hit) {
    case 'sound':
      return s.sound;
    case 'music':
      return s.music;
    case 'vibration':
      return s.vibration;
    case 'trajectory':
      return s.trajectory;
    case 'language':
      return s.language;
    default:
      return '';
  }
}

function isOn(s: GameSettings, hit: SettingsHit): boolean {
  switch (hit) {
    case 'sound':
      return s.sound;
    case 'music':
      return s.music;
    case 'vibration':
      return s.vibration;
    case 'trajectory':
      return s.trajectory;
    default:
      return false;
  }
}

function drawToggle(ctx: CanvasRenderingContext2D, row: Rect, on: boolean): void {
  const tw = Constants.SETTINGS_ROW_HEIGHT * 1.1;
  const th = Constants.SETTINGS_ROW_HEIGHT * 0.5;
  const r = new Rect(row.right - tw, row.centerY - th * 0.5, row.right, row.centerY + th * 0.5);
  ctx.fillStyle = css(on ? 0xff4caf50 : 0xff5a5a5a);
  roundRect(ctx, r, th * 0.5);
  ctx.fill();
  const knobR = th * 0.42;
  const knobCx = on ? r.right - knobR * 1.2 : r.left + knobR * 1.2;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(knobCx, r.centerY, knobR, 0, Math.PI * 2);
  ctx.fill();
}

function drawLanguageBadge(ctx: CanvasRenderingContext2D, row: Rect, lang: string): void {
  const th = Constants.SETTINGS_ROW_HEIGHT * 0.5;
  const badgeW = th * 1.6;
  const gap = th * 0.18;
  const left = row.right - (badgeW * 2 + gap);
  const top = row.centerY - th * 0.5;
  ['EN', 'RU'].forEach((code, i) => {
    const bLeft = left + i * (badgeW + gap);
    const r = new Rect(bLeft, top, bLeft + badgeW, top + th);
    const active = code.toLowerCase() === lang;
    ctx.fillStyle = css(active ? 0xff4caf50 : 0xff3a4654);
    roundRect(ctx, r, th * 0.4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = boldFont(th * 0.55);
    ctx.fillStyle = css(active ? 0xffffffff : 0xff90a0b0);
    ctx.fillText(code, r.centerX, r.centerY + th * 0.2);
  });
}
