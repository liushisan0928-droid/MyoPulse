import { EPS, TRAINABLE_FATIGUE } from '../types/myopulse';

export function isTrainable(rawFatigue: number): boolean {
  return rawFatigue <= TRAINABLE_FATIGUE + EPS;
}

export function exceedsThreshold(rawFatigue: number, threshold: number): boolean {
  return rawFatigue > threshold + EPS;
}

export function ceilWithEps(value: number): number {
  return value <= EPS ? 0 : Math.ceil(Math.max(0, value - EPS));
}
