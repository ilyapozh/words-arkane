export type BrickState = 'static' | 'falling' | 'gone';

export interface Brick {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  word: string;
  state: BrickState;
  vy: number; // used when falling
}

export interface Ball {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  launched: boolean;
}

export interface Paddle {
  x: number;
  y: number;
  w: number;
  h: number;
}
