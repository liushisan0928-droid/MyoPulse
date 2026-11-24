/**
 * 72 小时沙盘预览时钟（纯函数，可注入时钟）。
 * 契约（补丁第 6 节）：
 * - realNowMs 只在启动、回到现在、窗口重新聚焦时刷新；
 * - deltaHours > 0 或播放期间锁定 previewAnchorMs，目标时刻不随渲染漂移；
 * - 历史覆盖回顾永远只用 realNowMs。
 */

export const MAX_DELTA_HOURS = 72;
export const PLAY_STEP_MS = 80;

export function shouldLockPreview(deltaHours: number, playing: boolean): boolean {
  return deltaHours > 0 || playing;
}

/** 锁定锚点：已有锚点则保持不变，否则用当前真实时间一次性冻结。 */
export function lockAnchor(currentAnchor: number | null, realNowMs: number): number | null {
  return currentAnchor ?? realNowMs;
}

/** 推演目标时刻的基准：预览期间用冻结锚点，否则用真实时间。 */
export function resolveSimulationNow(realNowMs: number, previewAnchorMs: number | null): number {
  return previewAnchorMs ?? realNowMs;
}

export function clampDeltaHours(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_DELTA_HOURS, Math.max(0, Math.round(value)));
}