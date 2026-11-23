import { MUSCLE_IDS } from './muscles';
import type { ExerciseDefinition, Intensity, LoggedExercise, MuscleId } from '../types/myopulse';

const VALID_MUSCLE_IDS = new Set<string>(MUSCLE_IDS);

export const EXERCISES: ExerciseDefinition[] = [
  {
    exerciseId: 'bench_press', kind: 'exercise', name: '卧推', aliases: ['平板卧推', '杠铃卧推'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.55, triceps: 0.60 },
    stabilizerNotes: ['上背与躯干稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'incline_bench_press', kind: 'exercise', name: '上斜卧推', aliases: ['上斜哑铃推举'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.65, triceps: 0.55 },
    stabilizerNotes: ['上背与躯干稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'chest_fly', kind: 'exercise', name: '夹胸', aliases: ['飞鸟', '器械夹胸'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.20 },
    stabilizerNotes: ['肩胛稳定', '拉长位离心局部负荷高、系统负荷低'], systemicLoad: 16,
  },
  {
    exerciseId: 'overhead_press', kind: 'exercise', name: '推举', aliases: ['肩推', '哑铃推举'], category: 'strength',
    primaryWeights: { front_delts: 0.80, side_delts: 0.40 }, secondaryWeights: { triceps: 0.60 },
    stabilizerNotes: ['核心与上背稳定', '前平面推举以前束主导'], systemicLoad: 24,
  },
  {
    exerciseId: 'lateral_raise', kind: 'exercise', name: '侧平举', aliases: ['哑铃侧平举', '绳索侧平举'], category: 'strength',
    primaryWeights: { side_delts: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['上斜方肌可能辅助参与，本版不另计疲劳'], systemicLoad: 10,
  },
  {
    exerciseId: 'reverse_fly', kind: 'exercise', name: '反向飞鸟', aliases: ['俯身飞鸟', '蝴蝶机反向飞鸟'], category: 'strength',
    primaryWeights: { rear_delts: 1.00 }, secondaryWeights: { upper_back: 0.50 },
    stabilizerNotes: ['躯干稳定', '动作轨迹影响上背参与'], systemicLoad: 12,
  },
  {
    exerciseId: 'face_pull', kind: 'exercise', name: '面拉', aliases: ['绳索面拉'], category: 'strength',
    primaryWeights: { rear_delts: 0.75, upper_back: 0.50 }, secondaryWeights: { biceps: 0.20 },
    stabilizerNotes: ['躯干与肩袖稳定', '受肩袖限制负重低于重划船'], systemicLoad: 14,
  },
  {
    exerciseId: 'lat_pulldown', kind: 'exercise', name: '高位下拉', aliases: ['滑轮下拉'], category: 'strength',
    primaryWeights: { lats: 1.00 }, secondaryWeights: { biceps: 0.60, rear_delts: 0.40, upper_back: 0.35 },
    stabilizerNotes: ['核心与下背稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'pull_up', kind: 'exercise', name: '引体向上', aliases: ['辅助引体'], category: 'strength',
    primaryWeights: { lats: 1.00 }, secondaryWeights: { biceps: 0.65, rear_delts: 0.45, upper_back: 0.40 },
    stabilizerNotes: ['核心与下背稳定', '辅助重量未单独建模'], systemicLoad: 35,
  },
  {
    exerciseId: 'seated_row', kind: 'exercise', name: '坐姿划船', aliases: ['器械划船'], category: 'strength',
    primaryWeights: { lats: 0.70, upper_back: 0.85 }, secondaryWeights: { biceps: 0.50, rear_delts: 0.45, lower_back: 0.20 },
    stabilizerNotes: ['握距与躯干角度会改变背阔/上背侧重'], systemicLoad: 32,
  },
  {
    exerciseId: 'deadlift', kind: 'exercise', name: '硬拉', aliases: ['传统硬拉'], category: 'strength',
    primaryWeights: { hamstrings: 0.90, glutes: 0.90, lower_back: 0.95 }, secondaryWeights: { lats: 0.45, upper_back: 0.35 },
    stabilizerNotes: ['核心与握力稳定'], systemicLoad: 50,
  },
  {
    exerciseId: 'back_extension', kind: 'exercise', name: '背伸', aliases: ['山羊挺身', '罗马椅挺身'], category: 'strength',
    primaryWeights: { lower_back: 1.00 }, secondaryWeights: { glutes: 0.55, hamstrings: 0.45 },
    stabilizerNotes: ['幅度与负重未细分'], systemicLoad: 18,
  },
  {
    exerciseId: 'squat', kind: 'exercise', name: '深蹲', aliases: ['杠铃深蹲', '哈克深蹲'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.85 }, secondaryWeights: { lower_back: 0.50, hamstrings: 0.30, calves: 0.15 },
    stabilizerNotes: ['腘绳肌在深蹲中多呈近似等长稳定，协同权重已相对下调'], systemicLoad: 48,
  },
  {
    exerciseId: 'leg_press', kind: 'exercise', name: '腿举', aliases: ['倒蹬'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.65 }, secondaryWeights: { hamstrings: 0.35, calves: 0.20 },
    stabilizerNotes: ['脚位高低会影响臀/股四侧重'], systemicLoad: 38,
  },
  {
    exerciseId: 'leg_extension', kind: 'exercise', name: '坐姿腿屈伸', aliases: ['腿屈伸'], category: 'strength',
    primaryWeights: { quads: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['髋部与躯干稳定', '补齐下肢孤立前链动作'], systemicLoad: 16,
  },
  {
    exerciseId: 'romanian_deadlift', kind: 'exercise', name: '罗马尼亚硬拉', aliases: ['RDL'], category: 'strength',
    primaryWeights: { hamstrings: 1.00, glutes: 0.75 }, secondaryWeights: { lower_back: 0.60 },
    stabilizerNotes: ['上背等长稳定'], systemicLoad: 38,
  },
  {
    exerciseId: 'hip_thrust', kind: 'exercise', name: '臀推', aliases: ['臀桥'], category: 'strength',
    primaryWeights: { glutes: 1.00 }, secondaryWeights: { hamstrings: 0.40, lower_back: 0.15 },
    stabilizerNotes: ['躯干稳定'], systemicLoad: 28,
  },
  {
    exerciseId: 'leg_curl', kind: 'exercise', name: '腿弯举', aliases: ['俯卧腿弯举', '坐姿腿弯举'], category: 'strength',
    primaryWeights: { hamstrings: 1.00 }, secondaryWeights: { calves: 0.15 },
    stabilizerNotes: ['器械形式未细分'], systemicLoad: 16,
  },
  {
    exerciseId: 'calf_raise', kind: 'exercise', name: '提踵', aliases: ['站姿提踵', '坐姿提踵'], category: 'strength',
    primaryWeights: { calves: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['腓肠肌与比目鱼肌暂不细分'], systemicLoad: 10,
  },
  {
    exerciseId: 'biceps_curl', kind: 'exercise', name: '弯举', aliases: ['哑铃弯举', '杠铃弯举'], category: 'strength',
    primaryWeights: { biceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['前臂与肩带稳定'], systemicLoad: 12,
  },
  {
    exerciseId: 'triceps_pressdown', kind: 'exercise', name: '绳索下压', aliases: ['三头下压', '臂屈伸'], category: 'strength',
    primaryWeights: { triceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['肩带与躯干稳定'], systemicLoad: 12,
  },
  {
    exerciseId: 'crunch', kind: 'exercise', name: '卷腹', aliases: ['仰卧卷腹', '绳索卷腹'], category: 'strength',
    primaryWeights: { abs: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['颈部与髋屈肌不另计疲劳'], systemicLoad: 10,
  },
  {
    exerciseId: 'cardio_stairs', kind: 'exercise', name: '爬楼机', aliases: ['爬坡 30min+'], category: 'cardio',
    primaryWeights: { calves: 0.65, quads: 0.45 }, secondaryWeights: { glutes: 0.40, hamstrings: 0.25 },
    stabilizerNotes: ['速度、坡度与时长未细分'], systemicLoad: 18,
  },
  {
    exerciseId: 'cardio_run', kind: 'exercise', name: '户外跑步 5km+', aliases: ['跑步机跑步'], category: 'cardio',
    primaryWeights: { calves: 0.75 }, secondaryWeights: { hamstrings: 0.40, quads: 0.35, glutes: 0.25 },
    stabilizerNotes: ['配速与地形未细分'], systemicLoad: 20,
  },
  {
    exerciseId: 'cardio_walk', kind: 'exercise', name: '低强度慢走', aliases: ['椭圆机低强度情景'], category: 'cardio',
    primaryWeights: { calves: 0.20, quads: 0.15 }, secondaryWeights: {},
    stabilizerNotes: ['仅限低强度下肢有氧，不包含划船机'], systemicLoad: 5,
  },
  {
    exerciseId: 'generic_chest', kind: 'generic_template', name: '胸部综合训练（粗估）', aliases: ['胸部综合训练'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.55, triceps: 0.60 },
    stabilizerNotes: ['估算较粗'], systemicLoad: 30,
  },
  {
    exerciseId: 'generic_shoulders', kind: 'generic_template', name: '肩部综合训练（粗估）', aliases: ['肩部综合训练'], category: 'strength',
    primaryWeights: { front_delts: 0.80, side_delts: 0.70, rear_delts: 0.60 }, secondaryWeights: { triceps: 0.40, upper_back: 0.25 },
    stabilizerNotes: ['估算较粗'], systemicLoad: 24,
  },
  {
    exerciseId: 'generic_back', kind: 'generic_template', name: '背部综合训练（粗估）', aliases: ['背部综合训练'], category: 'strength',
    primaryWeights: { lats: 0.80, upper_back: 0.70 }, secondaryWeights: { biceps: 0.55, rear_delts: 0.40, lower_back: 0.30 },
    stabilizerNotes: ['估算较粗'], systemicLoad: 35,
  },
  {
    exerciseId: 'generic_lower_body', kind: 'generic_template', name: '下肢综合训练（粗估）', aliases: ['下肢综合训练'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.85 }, secondaryWeights: { hamstrings: 0.70, lower_back: 0.50, calves: 0.35 },
    stabilizerNotes: ['估算较粗'], systemicLoad: 48,
  },
  {
    exerciseId: 'generic_arms', kind: 'generic_template', name: '手臂综合训练（粗估）', aliases: ['手臂综合训练'], category: 'strength',
    primaryWeights: { biceps: 0.95, triceps: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['估算较粗'], systemicLoad: 15,
  },
  {
    exerciseId: 'generic_core', kind: 'generic_template', name: '核心综合训练（粗估）', aliases: ['核心综合训练'], category: 'strength',
    primaryWeights: { abs: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['估算较粗'], systemicLoad: 10,
  },
];

function validateWeights(weights: Partial<Record<MuscleId, number>>, label: string, issues: string[]) {
  for (const [muscleId, weight] of Object.entries(weights)) {
    if (!VALID_MUSCLE_IDS.has(muscleId)) issues.push(`${label}: 非法肌群 ${muscleId}`);
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0 || weight > 1) {
      issues.push(`${label}: 非法权重 ${muscleId}`);
    }
  }
}

export function validateExerciseLibrary(entries: ExerciseDefinition[]): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const entry of entries) {
    if (ids.has(entry.exerciseId)) issues.push(`重复动作 ID：${entry.exerciseId}`);
    ids.add(entry.exerciseId);
    if (entry.kind !== 'exercise' && entry.kind !== 'generic_template') issues.push(`${entry.exerciseId}: 非法 kind`);
    if (entry.category !== 'strength' && entry.category !== 'cardio') issues.push(`${entry.exerciseId}: 非法 category`);
    if (!entry.name || !Array.isArray(entry.aliases) || !Array.isArray(entry.stabilizerNotes)) issues.push(`${entry.exerciseId}: 缺少名称或说明`);
    if (!Number.isFinite(entry.systemicLoad) || entry.systemicLoad < 0) issues.push(`${entry.exerciseId}: 非法系统负荷`);
    validateWeights(entry.primaryWeights, `${entry.exerciseId}.primary`, issues);
    validateWeights(entry.secondaryWeights, `${entry.exerciseId}.secondary`, issues);
    const primaryIds = Object.keys(entry.primaryWeights);
    const secondaryIds = Object.keys(entry.secondaryWeights);
    if (primaryIds.length + secondaryIds.length === 0) issues.push(`${entry.exerciseId}: 主练与协同不能同时为空`);
    for (const id of primaryIds) {
      if (secondaryIds.includes(id)) issues.push(`${entry.exerciseId}: 主练与协同重复 ${id}`);
    }
  }
  return issues;
}

const libraryIssues = validateExerciseLibrary(EXERCISES);
if (libraryIssues.length > 0) {
  throw new Error(`动作库启动校验失败：${libraryIssues.join('；')}`);
}

export const EXERCISE_BY_ID = Object.fromEntries(
  EXERCISES.map((entry) => [entry.exerciseId, entry]),
) as Record<string, ExerciseDefinition>;

export const EXERCISE_COUNTS = {
  exercises: EXERCISES.filter((entry) => entry.kind === 'exercise').length,
  genericTemplates: EXERCISES.filter((entry) => entry.kind === 'generic_template').length,
  total: EXERCISES.length,
};

export function snapshotExercise(definition: ExerciseDefinition, intensity: Intensity): LoggedExercise {
  return {
    exerciseId: definition.exerciseId,
    kind: definition.kind,
    category: definition.category,
    name: definition.name,
    intensity,
    primaryWeights: { ...definition.primaryWeights },
    secondaryWeights: { ...definition.secondaryWeights },
    systemicLoad: definition.systemicLoad,
  };
}
