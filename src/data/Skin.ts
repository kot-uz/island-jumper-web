import type { Argb } from '../util/color';

/** Hair style drawn on top of the character's head. */
export type Hair = 'none' | 'short' | 'spiky' | 'tuft';

/** A purchasable player appearance. */
export interface Skin {
  readonly id: string;
  readonly displayName: string;
  readonly cost: number;
  readonly color: Argb;
  readonly hair: Hair;
  readonly glasses: boolean;
  readonly moustache: boolean;
  readonly accent: Argb;
}

function skin(id: string, displayName: string, cost: number, color: Argb, extra: Partial<Skin> = {}): Skin {
  return { id, displayName, cost, color, hair: 'none', glasses: false, moustache: false, accent: 0xff2a2a2a, ...extra };
}

/** Static catalog; the first entry is free and owned by default. */
export const Skins = {
  ALL: [
    skin('classic', 'Classic', 0, 0xffff6347),
    skin('mint', 'Mint', 30, 0xff26c6da, { glasses: true, accent: 0xff15323a }),
    skin('grape', 'Grape', 30, 0xff7e57c2, { hair: 'tuft', accent: 0xff2b1a3a }),
    skin('lemon', 'Lemon', 60, 0xffffd54f, { moustache: true, accent: 0xff6d4c2a }),
    skin('rose', 'Rose', 60, 0xffec407a, { hair: 'spiky', glasses: true, accent: 0xff3a2230 }),
    skin('shadow', 'Shadow', 120, 0xff37474f, { hair: 'short', moustache: true, glasses: true, accent: 0xff11161a }),
  ] as readonly Skin[],

  get DEFAULT(): Skin {
    return Skins.ALL[0];
  },

  byId(id: string): Skin {
    return Skins.ALL.find((s) => s.id === id) ?? Skins.DEFAULT;
  },
};
