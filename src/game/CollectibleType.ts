import type { Argb } from '../util/color';

export interface CollectibleType {
  readonly id: 'apple' | 'strawberry' | 'carrot';
  readonly mainColor: Argb;
  readonly accentColor: Argb;
}

export const CollectibleTypes: readonly CollectibleType[] = [
  { id: 'apple', mainColor: 0xffe53935, accentColor: 0xff795548 },
  { id: 'strawberry', mainColor: 0xffff1744, accentColor: 0xff33691e },
  { id: 'carrot', mainColor: 0xffff9100, accentColor: 0xff558b2f },
];

export function randomCollectible(): CollectibleType {
  return CollectibleTypes[Math.floor(Math.random() * CollectibleTypes.length)];
}
