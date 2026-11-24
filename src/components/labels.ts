import type { DecisionLevel, Intensity, MuscleId, MuscleStage } from '../types/myopulse';

export const STAGE_LABELS: Record<MuscleStage, string> = {
  untrained: '待激活',
  fatigued: '高疲劳区',
  recovering: '修复中',
  golden: '超量恢复估算窗口',
  detraining: '刺激间隔较长',
};

/** 与 SVG 五态一致的前端展示色；所有状态同时配有文字标签，颜色不是唯一表达。 */
export const STAGE_DOT_COLORS: Record<MuscleStage, string> = {
  untrained: '#527D78',
  fatigued: '#EF4444',
  recovering: '#F59E0B',
  golden: '#22C55E',
  detraining: '#8193A9',
};

export const STAGE_TEXT_COLORS: Record<MuscleStage, string> = {
  untrained: 'text-teal-300/80',
  fatigued: 'text-red-400',
  recovering: 'text-amber-400',
  golden: 'text-emerald-400',
  detraining: 'text-slate-400',
};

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