import type { AppStrings } from '../data/AppStrings';
import { Skins, type Skin } from '../data/Skin';
import { Constants } from '../util/Constants';
import { css } from '../util/color';
import { CharacterSprite } from './CharacterSprite';
import { boldFont } from './font';
import { IconFont, MaterialIcons } from './IconFont';
import { Rect, dimScreen, roundRect, uiColumnWidth } from './Rect';

export const SHOP_HIT_NONE = -2;
export const SHOP_HIT_CLOSE = -1;
const COLS = 2;

/** Shop button (right of the gear) + modal grid of skins. */
export class ShopUi {
  inset = { top: 0, left: 0 };

  private btnCx(): number {
    return this.inset.left + Constants.SETTINGS_GEAR_MARGIN + Constants.SETTINGS_GEAR_RADIUS * 3 + 24;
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
      icons.draw(ctx, MaterialIcons.SHOPPING_BAG, cx, cy, r * 1.45, 0xffffb300);
      return;
    }
    const bw = r * 0.78;
    const bh = r * 0.62;
    const left = cx - bw * 0.5;
    const top = cy - bh * 0.16;
    ctx.fillStyle = css(0xffffb300);
    ctx.beginPath();
    ctx.roundRect(left, top, bw, bh, r * 0.12);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.ellipse(cx, top - bh * 0.1, bw * 0.26, bh * 0.3, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  private panelRect(w: number, h: number): Rect {
    const pw = uiColumnWidth(w) * 0.88;
    const ph = h * 0.62;
    const left = (w - pw) * 0.5;
    const top = (h - ph) * 0.5;
    return new Rect(left, top, left + pw, top + ph);
  }

  private cellRect(panel: Rect, index: number): Rect {
    const rows = Math.ceil(Skins.ALL.length / COLS);
    const gx = 28;
    const gy = 24;
    const areaTop = panel.top + Constants.SHOP_TITLE_SIZE * 1.8;
    const areaBottom = panel.bottom - Constants.SHOP_TEXT_SIZE * 2.6;
    const cellW = (panel.width - gx * 2 - gx * (COLS - 1)) / COLS;
    const cellH = (areaBottom - areaTop - gy * (rows - 1)) / rows;
    const left = panel.left + gx + (index % COLS) * (cellW + gx);
    const top = areaTop + Math.floor(index / COLS) * (cellH + gy);
    return new Rect(left, top, left + cellW, top + cellH);
  }

  private closeRect(panel: Rect): Rect {
    const cw = panel.width * 0.45;
    const left = panel.centerX - cw * 0.5;
    const top = panel.bottom - Constants.SHOP_TEXT_SIZE * 2.2;
    return new Rect(left, top, left + cw, top + Constants.SHOP_TEXT_SIZE * 1.6);
  }

  /** SHOP_HIT_CLOSE, SHOP_HIT_NONE, or a skin index. */
  hitPanel(x: number, y: number, w: number, h: number): number {
    const panel = this.panelRect(w, h);
    if (this.closeRect(panel).contains(x, y)) return SHOP_HIT_CLOSE;
    for (let i = 0; i < Skins.ALL.length; i++) if (this.cellRect(panel, i).contains(x, y)) return i;
    return SHOP_HIT_NONE;
  }

  drawPanel(ctx: CanvasRenderingContext2D, coins: number, owned: ReadonlySet<string>, selectedId: string, strings: AppStrings, w: number, h: number): void {
    dimScreen(ctx, w, h);
    const panel = this.panelRect(w, h);
    ctx.fillStyle = css(0xf21e2630);
    roundRect(ctx, panel, 32);
    ctx.fill();

    ctx.font = boldFont(Constants.SHOP_TITLE_SIZE);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(strings.shop, panel.left + 28, panel.top + Constants.SHOP_TITLE_SIZE * 1.2);
    ctx.textAlign = 'right';
    ctx.fillStyle = css(0xffffd54f);
    ctx.fillText(`◉ ${coins}`, panel.right - 28, panel.top + Constants.SHOP_TITLE_SIZE * 1.2);

    Skins.ALL.forEach((skin, i) => {
      drawCell(ctx, this.cellRect(panel, i), skin, owned.has(skin.id), skin.id === selectedId, coins, strings);
    });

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

function drawCell(ctx: CanvasRenderingContext2D, cell: Rect, skin: Skin, owned: boolean, selected: boolean, _coins: number, strings: AppStrings): void {
  ctx.fillStyle = css(selected ? 0xff2e7d32 : 0xff2a323c);
  roundRect(ctx, cell, 20);
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = css(0xff8bc34a);
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  const charW = cell.height * 0.4;
  const charX = cell.centerX - charW * 0.5;
  const charY = cell.top + cell.height * 0.16;
  CharacterSprite.draw(ctx, charX, charY, charW, charW, skin);

  ctx.textAlign = 'center';
  ctx.font = boldFont(Constants.SHOP_TEXT_SIZE);
  ctx.fillStyle = '#fff';
  ctx.fillText(skin.displayName, cell.centerX, charY + charW + Constants.SHOP_TEXT_SIZE * 1.1);

  const [status, color] = selected
    ? [strings.selected, 0xff8bc34a]
    : owned
      ? [strings.owned, 0xffffffff]
      : [`◉ ${skin.cost}`, 0xffffd54f];
  ctx.fillStyle = css(color);
  ctx.fillText(status, cell.centerX, cell.bottom - Constants.SHOP_TEXT_SIZE * 0.5);
}
