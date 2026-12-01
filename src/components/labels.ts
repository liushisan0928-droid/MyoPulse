import type { DecisionLevel, Intensity, MuscleId, MuscleStage } from '../types/myopulse';

export const STAGE_LABELS: Record<MuscleStage, string> = {
  untrained: '待激活',
  fatigued: '高疲劳区',
  recovering: '修复中',
  golden: '超量恢复估算窗口',
  detraining: '刺激间隔较长',
};

/** 与 SVG 五态一致的前端展示色（Oura 陶土/赭黄/橄榄/灰蓝/石灰）；所有状态同时配有文字标签。 */
export const STAGE_DOT_COLORS: Record<MuscleStage, string> = {
  untrained: '#C7C3BA',
  fatigued: '#A84B3F',
  recovering: '#B07A2E',
  golden: '#5C6F5D',
  detraining: '#7E8C9E',
};

/** 文字色全部满足 WCAG AA（≥4.5:1 对纸底）；#B07A2E 等浅色只用于填充/描边/图标。 */
export const STAGE_TEXT_COLORS: Record<MuscleStage, string> = {
  untrained: 'text-[#6E6A60]',
  fatigued: 'text-[#A84B3F]',
  recovering: 'text-[#8A5E1F]',
  golden: 'text-[#4E6350]',
  detraining: 'text-[#5F6B77]',
};

/** 浅色状态圆点的 1px 描边（非文本对比 ≥3:1）；待激活石灰填充本身仅 1.56:1。 */
export const STAGE_DOT_RINGS: Partial<Record<MuscleStage, string>> = {
  untrained: '#8A8578',
};

export function stageDotStyle(stage: MuscleStage): { backgroundColor: string; boxShadow?: string } {
  const ring = STAGE_DOT_RINGS[stage];
  return {
    backgroundColor: STAGE_DOT_COLORS[stage],
    ...(ring ? { boxShadow: `0 0 0 1px ${ring}` } : {}),
  };
}

export const SHORT_MUSCLE_NAMES: Record<MuscleId, string> = {
  chest: '胸肌',
  front_delts: '前束',
  side_delts: '中束',
  rear_delts: '后束',
  lats: '背阔',
  upper_back: '上背',
  lower_back: '下背',
  biceps: '二头',
  triceps: '三头',
  abs: '核心',
  quads: '股四',
  glutes: '臀',
  hamstrings: '腘绳',
  calves: '小腿',
};

export const INTENSITY_LABELS: Record<Intensity, string> = {
  low: '轻度',
  medium: '常规',
  high: '高强度',
};

export const DECISION_LABELS: Record<DecisionLevel, string> = {
  red: '红灯',
  yellow: '黄灯',
  green: '绿灯',
};

export function formatHours(hours: number): string {
  return hours === 0 ? '现在' : `约 ${hours}h`;
}

export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('zh-CN', {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric' });
}

/** datetime-local 输入框使用的本地时间格式 */
export function toDatetimeLocalValue(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}