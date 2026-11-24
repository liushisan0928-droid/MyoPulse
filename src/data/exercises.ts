import { MUSCLE_IDS } from './muscles';
import type { ExerciseDefinition, Intensity, LoggedExercise, MuscleId } from '../types/myopulse';

const VALID_MUSCLE_IDS = new Set<string>(MUSCLE_IDS);

export const EXERCISES: ExerciseDefinition[] = [
  // ---- 胸部（8 项）----
  {
    exerciseId: 'bench_press', kind: 'exercise', name: '卧推', aliases: ['平板卧推', '杠铃卧推', '哑铃卧推'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.55, triceps: 0.60 },
    stabilizerNotes: ['上背与躯干稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'incline_bench_press', kind: 'exercise', name: '上斜卧推', aliases: ['上斜杠铃卧推', '上斜哑铃推举'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.65, triceps: 0.55 },
    stabilizerNotes: ['上背与躯干稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'chest_fly', kind: 'exercise', name: '器械夹胸', aliases: ['蝴蝶机夹胸', '哑铃飞鸟', '夹胸'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.20 },
    stabilizerNotes: ['肩胛稳定', '拉长位离心局部负荷高、系统负荷低'], systemicLoad: 16,
  },
  {
    exerciseId: 'machine_chest_press', kind: 'exercise', name: '坐姿器械推胸', aliases: ['悍马机推胸', '固定器械推胸'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.45, triceps: 0.55 },
    stabilizerNotes: ['靠背支撑，系统负荷低于自由重量卧推'], systemicLoad: 22,
  },
  {
    exerciseId: 'decline_bench_press', kind: 'exercise', name: '下斜卧推', aliases: ['下斜推胸', '下斜杠铃卧推'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { triceps: 0.60, front_delts: 0.40 },
    stabilizerNotes: ['上背稳定，肩前束参与略低于平板'], systemicLoad: 28,
  },
  {
    exerciseId: 'chest_dip', kind: 'exercise', name: '双杠臂屈伸', aliases: ['负重双杠', '双杠屈臂撑'], category: 'strength',
    primaryWeights: { chest: 0.90, triceps: 0.85 }, secondaryWeights: { front_delts: 0.55 },
    stabilizerNotes: ['躯干前倾角度影响胸/三头占比'], systemicLoad: 26,
  },
  {
    exerciseId: 'cable_crossover', kind: 'exercise', name: '龙门架绳索夹胸', aliases: ['高位夹胸', '低位夹胸', '绳索飞鸟'], category: 'strength',
    primaryWeights: { chest: 0.95 }, secondaryWeights: { front_delts: 0.25 },
    stabilizerNotes: ['核心抗旋转稳定'], systemicLoad: 14,
  },
  {
    exerciseId: 'push_up', kind: 'exercise', name: '俯卧撑', aliases: ['负重俯卧撑', '自重俯卧撑'], category: 'strength',
    primaryWeights: { chest: 0.85 }, secondaryWeights: { front_delts: 0.45, triceps: 0.55, abs: 0.20 },
    stabilizerNotes: ['全身核心抗伸展稳定'], systemicLoad: 18,
  },
  // ---- 肩部（8 项）----
  {
    exerciseId: 'overhead_press', kind: 'exercise', name: '推举', aliases: ['肩推', '哑铃推举', '杠铃推举'], category: 'strength',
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
    exerciseId: 'machine_shoulder_press', kind: 'exercise', name: '坐姿器械推肩', aliases: ['史密斯推举', '悍马机推肩'], category: 'strength',
    primaryWeights: { front_delts: 0.85, side_delts: 0.40 }, secondaryWeights: { triceps: 0.55 },
    stabilizerNotes: ['靠背固定躯干，系统疲劳低于站姿自由推举'], systemicLoad: 18,
  },
  {
    exerciseId: 'front_raise', kind: 'exercise', name: '前平举', aliases: ['哑铃前平举', '绳索前平举', '杠铃片前平举'], category: 'strength',
    primaryWeights: { front_delts: 0.95 }, secondaryWeights: { side_delts: 0.15 },
    stabilizerNotes: ['躯干防借力摆动稳定'], systemicLoad: 10,
  },
  {
    exerciseId: 'upright_row', kind: 'exercise', name: '直立划船', aliases: ['绳索提拉', '杠铃直立划船'], category: 'strength',
    primaryWeights: { side_delts: 0.85, upper_back: 0.60 }, secondaryWeights: { front_delts: 0.35, biceps: 0.25 },
    stabilizerNotes: ['握距决定中束与斜方占比'], systemicLoad: 18,
  },
  {
    exerciseId: 'rear_delt_row', kind: 'exercise', name: '高位宽距划船', aliases: ['绳索后束划船', '宽距上背划船'], category: 'strength',
    primaryWeights: { rear_delts: 0.90, upper_back: 0.70 }, secondaryWeights: { biceps: 0.35 },
    stabilizerNotes: ['肩外展大角度拉动，减少背阔肌主导'], systemicLoad: 20,
  },
  // ---- 背部与下背（13 项）----
  {
    exerciseId: 'lat_pulldown', kind: 'exercise', name: '高位下拉', aliases: ['滑轮下拉', '宽距下拉', '对握下拉'], category: 'strength',
    primaryWeights: { lats: 1.00 }, secondaryWeights: { biceps: 0.60, rear_delts: 0.40, upper_back: 0.35 },
    stabilizerNotes: ['核心与下背稳定'], systemicLoad: 30,
  },
  {
    exerciseId: 'pull_up', kind: 'exercise', name: '引体向上', aliases: ['辅助引体', '负重引体'], category: 'strength',
    primaryWeights: { lats: 1.00 }, secondaryWeights: { biceps: 0.65, rear_delts: 0.45, upper_back: 0.40 },
    stabilizerNotes: ['核心与下背稳定', '辅助重量未单独建模'], systemicLoad: 35,
  },
  {
    exerciseId: 'seated_row', kind: 'exercise', name: '坐姿划船', aliases: ['绳索坐姿划船', '水平划船'], category: 'strength',
    primaryWeights: { lats: 0.70, upper_back: 0.85 }, secondaryWeights: { biceps: 0.50, rear_delts: 0.45, lower_back: 0.20 },
    stabilizerNotes: ['握距与躯干角度会改变背阔/上背侧重'], systemicLoad: 32,
  },
  {
    exerciseId: 'deadlift', kind: 'exercise', name: '传统硬拉', aliases: ['硬拉', '杠铃硬拉'], category: 'strength',
    primaryWeights: { hamstrings: 0.90, glutes: 0.90, lower_back: 0.95 }, secondaryWeights: { lats: 0.45, upper_back: 0.35 },
    stabilizerNotes: ['核心与握力稳定', '全身系统负荷最高'], systemicLoad: 50,
  },
  {
    exerciseId: 'back_extension', kind: 'exercise', name: '俯身山羊挺身', aliases: ['背伸', '山羊挺身', '罗马椅挺身'], category: 'strength',
    primaryWeights: { lower_back: 1.00 }, secondaryWeights: { glutes: 0.55, hamstrings: 0.45 },
    stabilizerNotes: ['后链髋铰链动作，连带臀与腘绳肌'], systemicLoad: 18,
  },
  {
    exerciseId: 'seated_back_extension_machine', kind: 'exercise', name: '坐姿下背伸展器械', aliases: ['下背机', '坐姿背伸器械'], category: 'strength',
    primaryWeights: { lower_back: 1.00 }, secondaryWeights: { glutes: 0.15 },
    stabilizerNotes: ['骨盆锁定，比山羊挺身更孤立竖脊肌'], systemicLoad: 14,
  },
  {
    exerciseId: 'chest_supported_row', kind: 'exercise', name: '胸托划船', aliases: ['悍马机划船', '胸托T杠划船', '俯卧斜板划船'], category: 'strength',
    primaryWeights: { upper_back: 0.90, lats: 0.75 }, secondaryWeights: { biceps: 0.50, rear_delts: 0.45 },
    stabilizerNotes: ['胸垫卸掉下背负荷，下背疲劳时首选'], systemicLoad: 24,
  },
  {
    exerciseId: 'barbell_row', kind: 'exercise', name: '杠铃俯身划船', aliases: ['俯身划船', '俯身T杠划船'], category: 'strength',
    primaryWeights: { lats: 0.85, upper_back: 0.85 }, secondaryWeights: { lower_back: 0.55, biceps: 0.50, rear_delts: 0.40 },
    stabilizerNotes: ['无胸托，下背等长负担与系统负荷较高'], systemicLoad: 40,
  },
  {
    exerciseId: 'dumbbell_row', kind: 'exercise', name: '单臂哑铃划船', aliases: ['单手划船', '哑铃划船'], category: 'strength',
    primaryWeights: { lats: 0.95, upper_back: 0.65 }, secondaryWeights: { biceps: 0.50, rear_delts: 0.40, lower_back: 0.25 },
    stabilizerNotes: ['单侧支撑，下背负荷介于胸托与杠铃之间'], systemicLoad: 28,
  },
  {
    exerciseId: 'straight_arm_pulldown', kind: 'exercise', name: '绳索直臂下压', aliases: ['直臂下压', '仰卧哑铃上拉'], category: 'strength',
    primaryWeights: { lats: 0.90 }, secondaryWeights: { triceps: 0.20, abs: 0.20 },
    stabilizerNotes: ['孤立背阔肌，几乎不消耗肱二头肌'], systemicLoad: 12,
  },
  {
    exerciseId: 'rack_pull', kind: 'exercise', name: '架上硬拉', aliases: ['半程硬拉', '高位硬拉'], category: 'strength',
    primaryWeights: { lower_back: 0.90, upper_back: 0.80 }, secondaryWeights: { glutes: 0.70, hamstrings: 0.60, lats: 0.45 },
    stabilizerNotes: ['截短下段行程，上背与下背占比更高'], systemicLoad: 44,
  },
  {
    exerciseId: 'shrug', kind: 'exercise', name: '耸肩', aliases: ['哑铃耸肩', '杠铃耸肩', '史密斯耸肩'], category: 'strength',
    primaryWeights: { upper_back: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['专项刺激斜方肌上中束'], systemicLoad: 14,
  },
  {
    exerciseId: 'good_morning', kind: 'exercise', name: '早安式体前屈', aliases: ['杠铃早安式'], category: 'strength',
    primaryWeights: { lower_back: 0.90, hamstrings: 0.85 }, secondaryWeights: { glutes: 0.65 },
    stabilizerNotes: ['后链与下背高张力铰链动作'], systemicLoad: 34,
  },
  // ---- 下肢（13 项）----
  {
    exerciseId: 'squat', kind: 'exercise', name: '深蹲', aliases: ['杠铃深蹲', '颈后深蹲', '颈前深蹲'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.85 }, secondaryWeights: { lower_back: 0.50, hamstrings: 0.30, calves: 0.15 },
    stabilizerNotes: ['腘绳肌在深蹲中多呈近似等长稳定，协同权重已相对下调'], systemicLoad: 48,
  },
  {
    exerciseId: 'leg_press', kind: 'exercise', name: '腿举', aliases: ['倒蹬', '斜躺腿举'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.65 }, secondaryWeights: { hamstrings: 0.35, calves: 0.20 },
    stabilizerNotes: ['脚位高低会影响臀/股四侧重'], systemicLoad: 38,
  },
  {
    exerciseId: 'leg_extension', kind: 'exercise', name: '坐姿腿屈伸', aliases: ['腿屈伸', '股四头肌伸展机'], category: 'strength',
    primaryWeights: { quads: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['髋部与躯干稳定，孤立股四头肌'], systemicLoad: 16,
  },
  {
    exerciseId: 'romanian_deadlift', kind: 'exercise', name: '罗马尼亚硬拉', aliases: ['RDL', '哑铃RDL', '直腿硬拉'], category: 'strength',
    primaryWeights: { hamstrings: 1.00, glutes: 0.75 }, secondaryWeights: { lower_back: 0.60 },
    stabilizerNotes: ['上背等长稳定，后链拉长位负荷高'], systemicLoad: 38,
  },
  {
    exerciseId: 'hip_thrust', kind: 'exercise', name: '臀推', aliases: ['杠铃臀推', '臀桥', '臀推机'], category: 'strength',
    primaryWeights: { glutes: 1.00 }, secondaryWeights: { hamstrings: 0.40, lower_back: 0.15 },
    stabilizerNotes: ['躯干稳定，下背负担低于硬拉'], systemicLoad: 28,
  },
  {
    exerciseId: 'leg_curl', kind: 'exercise', name: '腿弯举', aliases: ['俯卧腿弯举', '坐姿腿弯举'], category: 'strength',
    primaryWeights: { hamstrings: 1.00 }, secondaryWeights: { calves: 0.15 },
    stabilizerNotes: ['孤立腘绳肌，膝屈曲位发力'], systemicLoad: 16,
  },
  {
    exerciseId: 'calf_raise', kind: 'exercise', name: '提踵', aliases: ['站姿提踵', '坐姿提踵'], category: 'strength',
    primaryWeights: { calves: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['腓肠肌与比目鱼肌暂不细分'], systemicLoad: 10,
  },
  {
    exerciseId: 'hack_squat', kind: 'exercise', name: '哈克深蹲', aliases: ['倒蹬深蹲机', '哈克机'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.75 }, secondaryWeights: { hamstrings: 0.25, calves: 0.15 },
    stabilizerNotes: ['靠背轨道卸掉下背负荷，专注股四'], systemicLoad: 38,
  },
  {
    exerciseId: 'bulgarian_split_squat', kind: 'exercise', name: '保加利亚分腿蹲', aliases: ['后脚抬高分腿蹲'], category: 'strength',
    primaryWeights: { quads: 0.95, glutes: 0.90 }, secondaryWeights: { hamstrings: 0.35, calves: 0.20 },
    stabilizerNotes: ['单腿高强度蹲类，平衡与代谢压力高'], systemicLoad: 36,
  },
  {
    exerciseId: 'lunge', kind: 'exercise', name: '箭步蹲', aliases: ['行走箭步蹲', '哑铃弓步蹲'], category: 'strength',
    primaryWeights: { quads: 0.85, glutes: 0.80 }, secondaryWeights: { hamstrings: 0.35, calves: 0.25 },
    stabilizerNotes: ['单腿动态蹲类'], systemicLoad: 32,
  },
  {
    exerciseId: 'sumo_deadlift', kind: 'exercise', name: '相扑硬拉', aliases: ['宽距硬拉'], category: 'strength',
    primaryWeights: { glutes: 0.90, hamstrings: 0.75, quads: 0.70 }, secondaryWeights: { lower_back: 0.75, upper_back: 0.35 },
    stabilizerNotes: ['相比传统硬拉股四占比更高、下背略减'], systemicLoad: 48,
  },
  {
    exerciseId: 'hip_abduction', kind: 'exercise', name: '坐姿髋外展', aliases: ['器械分腿外展', '臀外展机'], category: 'strength',
    primaryWeights: { glutes: 0.85 }, secondaryWeights: {},
    stabilizerNotes: ['孤立臀中/臀大肌外展'], systemicLoad: 10,
  },
  {
    exerciseId: 'glute_kickback', kind: 'exercise', name: '绳索后踢', aliases: ['器械后蹬臀', '龙门架后踢腿'], category: 'strength',
    primaryWeights: { glutes: 0.90 }, secondaryWeights: { hamstrings: 0.30 },
    stabilizerNotes: ['孤立伸髋'], systemicLoad: 12,
  },
  // ---- 手臂与核心（12 项）----
  {
    exerciseId: 'biceps_curl', kind: 'exercise', name: '弯举', aliases: ['哑铃弯举', '杠铃弯举', '曲杆弯举'], category: 'strength',
    primaryWeights: { biceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['前臂与肩带稳定'], systemicLoad: 12,
  },
  {
    exerciseId: 'triceps_pressdown', kind: 'exercise', name: '绳索下压', aliases: ['三头下压', 'V杆下压'], category: 'strength',
    primaryWeights: { triceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['肩带与躯干稳定'], systemicLoad: 12,
  },
  {
    exerciseId: 'hammer_curl', kind: 'exercise', name: '锤式弯举', aliases: ['哑铃锤式', '绳索锤式弯举'], category: 'strength',
    primaryWeights: { biceps: 0.90 }, secondaryWeights: {},
    stabilizerNotes: ['同步刺激肱肌与肱桡肌，本版归入二头'], systemicLoad: 11,
  },
  {
    exerciseId: 'preacher_curl', kind: 'exercise', name: '牧师凳弯举', aliases: ['器械二头弯举', '斜托弯举'], category: 'strength',
    primaryWeights: { biceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['锁定上臂防借力'], systemicLoad: 10,
  },
  {
    exerciseId: 'incline_dumbbell_curl', kind: 'exercise', name: '上斜哑铃弯举', aliases: ['上斜二头弯举'], category: 'strength',
    primaryWeights: { biceps: 1.00 }, secondaryWeights: { front_delts: 0.15 },
    stabilizerNotes: ['肩伸位拉长二头长头'], systemicLoad: 11,
  },
  {
    exerciseId: 'overhead_triceps_extension', kind: 'exercise', name: '过头臂屈伸', aliases: ['过头绳索臂屈伸', '过头哑铃臂屈伸'], category: 'strength',
    primaryWeights: { triceps: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['肩屈位充分拉长三头长头'], systemicLoad: 12,
  },
  {
    exerciseId: 'skull_crusher', kind: 'exercise', name: '仰卧臂屈伸', aliases: ['仰卧杠铃臂屈伸', '碎颅者'], category: 'strength',
    primaryWeights: { triceps: 1.00 }, secondaryWeights: { front_delts: 0.15 },
    stabilizerNotes: ['肘关节主导伸展，肩前束轻度稳定'], systemicLoad: 13,
  },
  {
    exerciseId: 'crunch', kind: 'exercise', name: '卷腹', aliases: ['仰卧卷腹', '绳索卷腹', '器械卷腹'], category: 'strength',
    primaryWeights: { abs: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['颈部与髋屈肌不另计疲劳'], systemicLoad: 10,
  },
  {
    exerciseId: 'hanging_leg_raise', kind: 'exercise', name: '悬垂举腿', aliases: ['罗马椅举腿', '单杠举腿'], category: 'strength',
    primaryWeights: { abs: 1.00 }, secondaryWeights: {},
    stabilizerNotes: ['高张力脊柱屈曲核心动作'], systemicLoad: 14,
  },
  {
    exerciseId: 'ab_wheel', kind: 'exercise', name: '健腹轮', aliases: ['跪姿健腹轮', '腹肌轮'], category: 'strength',
    primaryWeights: { abs: 1.00 }, secondaryWeights: { lats: 0.25, lower_back: 0.20 },
    stabilizerNotes: ['高强度抗伸展核心训练'], systemicLoad: 16,
  },
  {
    exerciseId: 'plank', kind: 'exercise', name: '平板支撑', aliases: ['负重平板支撑'], category: 'strength',
    primaryWeights: { abs: 0.70 }, secondaryWeights: { front_delts: 0.20, lower_back: 0.15 },
    stabilizerNotes: ['等长抗伸展稳定'], systemicLoad: 8,
  },
  {
    exerciseId: 'cable_woodchop', kind: 'exercise', name: '绳索伐木', aliases: ['俄罗斯转体', '侧腹转体'], category: 'strength',
    primaryWeights: { abs: 0.85 }, secondaryWeights: { lower_back: 0.15 },
    stabilizerNotes: ['腹斜肌旋转与抗旋转训练'], systemicLoad: 11,
  },
  // ---- 有氧与体能（7 项）----
  {
    exerciseId: 'cardio_stairs', kind: 'exercise', name: '爬楼机 30min+', aliases: ['爬坡', '登山机', '爬楼'], category: 'cardio',
    primaryWeights: { calves: 0.65, quads: 0.45 }, secondaryWeights: { glutes: 0.40, hamstrings: 0.25 },
    stabilizerNotes: ['持续向心登阶，对股四与小腿干扰明显'], systemicLoad: 18,
  },
  {
    exerciseId: 'cardio_run', kind: 'exercise', name: '户外跑步 5km+', aliases: ['跑步机跑步', '慢跑', '长跑'], category: 'cardio',
    primaryWeights: { calves: 0.75 }, secondaryWeights: { hamstrings: 0.40, quads: 0.35, glutes: 0.25 },
    stabilizerNotes: ['反复落地离心冲击，小腿与后链消耗高'], systemicLoad: 20,
  },
  {
    exerciseId: 'cardio_walk', kind: 'exercise', name: '低强度慢走', aliases: ['坡度散步', '日常快走'], category: 'cardio',
    primaryWeights: { calves: 0.20, quads: 0.15 }, secondaryWeights: {},
    stabilizerNotes: ['极低冲击恢复性有氧'], systemicLoad: 5,
  },
  {
    exerciseId: 'cardio_cycling', kind: 'exercise', name: '动感单车 / 功率车 30min+', aliases: ['固定单车', '骑行台'], category: 'cardio',
    primaryWeights: { quads: 0.45 }, secondaryWeights: { glutes: 0.25, calves: 0.25, hamstrings: 0.15 },
    stabilizerNotes: ['无落地离心冲击，股四代谢疲劳为主'], systemicLoad: 15,
  },
  {
    exerciseId: 'cardio_rowing', kind: 'exercise', name: '划船机有氧 20min+', aliases: ['风阻划船机', '赛艇机'], category: 'cardio',
    primaryWeights: { lats: 0.35, quads: 0.35 }, secondaryWeights: { upper_back: 0.30, lower_back: 0.25, biceps: 0.25, hamstrings: 0.20 },
    stabilizerNotes: ['全身拉类与蹬伸混合有氧'], systemicLoad: 20,
  },
  {
    exerciseId: 'cardio_elliptical', kind: 'exercise', name: '椭圆机 30min+', aliases: ['太空漫步机'], category: 'cardio',
    primaryWeights: { quads: 0.30, calves: 0.30 }, secondaryWeights: { glutes: 0.25 },
    stabilizerNotes: ['低关节冲击下肢有氧'], systemicLoad: 12,
  },
  {
    exerciseId: 'cardio_hiit_jump', kind: 'exercise', name: '跳绳 / HIIT 20min+', aliases: ['间歇跑', '波比跳', '高强度间歇'], category: 'cardio',
    primaryWeights: { calves: 0.80, quads: 0.45 }, secondaryWeights: { hamstrings: 0.35, glutes: 0.30 },
    stabilizerNotes: ['高冲击跳跃与无氧代谢，系统与小腿负荷高'], systemicLoad: 24,
  },
  // ---- 大区域粗估兜底模板（6 项）----
  {
    exerciseId: 'generic_chest', kind: 'generic_template', name: '胸部综合训练（粗估）', aliases: ['练胸日', '推胸模板'], category: 'strength',
    primaryWeights: { chest: 1.00 }, secondaryWeights: { front_delts: 0.55, triceps: 0.60 },
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 30,
  },
  {
    exerciseId: 'generic_shoulders', kind: 'generic_template', name: '肩部综合训练（粗估）', aliases: ['练肩日', '肩部模板'], category: 'strength',
    primaryWeights: { front_delts: 0.80, side_delts: 0.70, rear_delts: 0.60 }, secondaryWeights: { triceps: 0.40, upper_back: 0.25 },
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 24,
  },
  {
    exerciseId: 'generic_back', kind: 'generic_template', name: '背部综合训练（粗估）', aliases: ['练背日', '背部模板'], category: 'strength',
    primaryWeights: { lats: 0.80, upper_back: 0.70 }, secondaryWeights: { biceps: 0.55, rear_delts: 0.40, lower_back: 0.30 },
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 35,
  },
  {
    exerciseId: 'generic_lower_body', kind: 'generic_template', name: '下肢综合训练（粗估）', aliases: ['练腿日', '下肢模板'], category: 'strength',
    primaryWeights: { quads: 1.00, glutes: 0.85 }, secondaryWeights: { hamstrings: 0.70, lower_back: 0.50, calves: 0.35 },
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 48,
  },
  {
    exerciseId: 'generic_arms', kind: 'generic_template', name: '手臂综合训练（粗估）', aliases: ['二三头日', '手臂模板'], category: 'strength',
    primaryWeights: { biceps: 0.95, triceps: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 15,
  },
  {
    exerciseId: 'generic_core', kind: 'generic_template', name: '核心综合训练（粗估）', aliases: ['腹肌日', '核心模板'], category: 'strength',
    primaryWeights: { abs: 0.95 }, secondaryWeights: {},
    stabilizerNotes: ['大区域粗估兜底，估算较粗'], systemicLoad: 10,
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