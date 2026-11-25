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

/** 本地日期 key（YYYY-MM-DD），与训练日历口径一致。 */
export function localDayKey(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 日历选中日期 → 新记录默认发生时间：取该日的当前时分，并严格钳制 <= nowMs。 */
export function calendarDefaultPerformedAtMs(dayKey: string | null, nowMs: number): number | null {
  if (!dayKey) return null;
  const parts = dayKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((value) => !Number.isFinite(value))) return null;
  const now = new Date(nowMs);
  const at = new Date(parts[0], parts[1] - 1, parts[2], now.getHours(), now.getMinutes(), 0, 0).getTime();
  return Math.min(at, nowMs);
}