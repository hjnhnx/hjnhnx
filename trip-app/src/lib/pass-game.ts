// "Vượt Đèo": shared by the game (client) and the score check (server).

/** Logical playfield; the canvas scales it to the screen. */
export const PASS_W = 360;
export const PASS_H = 600;
export const PASS_GROUND = 64;

export const PASS_GRAVITY = 1500; // px/s²
export const PASS_FLAP = -440; // px/s
export const PASS_PILLAR_W = 64;
export const PASS_SPACING = 230; // px between pillars

/** Scrolling speed: a bit faster as the score grows. */
export const passSpeed = (score: number) => 150 + Math.min(score * 2, 70);
/** The gap between the top and bottom pillar: a bit tighter as the score grows. */
export const passGap = (score: number) => 165 - Math.min(score, 35);
