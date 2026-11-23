# MyoPulse — 肌肉恢复与训练决策沙盘（PRD & 算法说明书 v2.3 封版 · 方案 A）

> 状态：已封版（Option A 同次训练边际递减汇总；暂不做界面视觉重设计，优先跑通数据模型、动作录入、算法与交互闭环）。
> 配套文档：`docs/muscle-action-mapping-v2.3.md`。

---

## 1. 产品定位与工程铁律

### 1.1 产品定位
一款面向力量与有氧混合训练者的**纯前端人体恢复情景推演沙盘**。用户按**真实日期/时间 + 具体动作**记录训练，系统通过**后台 14 肌群 / 前台 6 大区域**架构、主/协同肌疲劳传导、同次训练边际递减汇总、局部肌群与**系统训练准备度（Systemic Readiness）**双轨模型、72 小时动态推演滑块及中性训练覆盖回顾，帮助用户理解：
1. 本次训练主要练到了哪些部位、还带到了哪些协同肌群。
2. 当前及未来 72 小时各部位的恢复状态与协同风险。
3. 仅从近期已记录日志看，各部位的训练覆盖情况。

本产品是启发式情景推演工具，不是经过个体标定的生理测量工具，不提供医疗诊断，也不承诺精确预测真实恢复时间。

### 1.2 技术栈、存储与本阶段开发范围
- **运行架构**：纯前端单页应用（SPA），不引入后端服务、数据库、账号登录或外部 API 请求。
- **技术栈**：React 18 + Vite + TypeScript + Tailwind CSS + `lucide-react`。
- **人体图**：不使用第三方解剖库；采用自研模块化 SVG 组件，包含 14 个独立肌群 ID。
- **唯一数据源**：所有肌群状态、双倒计时、系统准备度与训练覆盖均由 `(workoutSessions, lifestyleScenario, nowTimestamp, deltaHours)` 经纯函数实时推导。
- **本地存储（不做 v2.2 迁移）**：直接切换至全新 `myopulse_v23_` 前缀分别存储 `workoutSessions`、`lifestyleScenario` 与 `ignoredCoverageMuscles`。不编写旧版 v2.2 迁移代码或 `legacy_` 兼容层。
- **本阶段视觉边界（重要）**：**本阶段暂不做界面视觉重设计、换肤或复杂动效抛光**。保持干净、克制、可读的功能骨架布局，优先把 14 肌群引擎、动作录入、时间推演、覆盖回顾与数值测试全部跑通；视觉风格升级留待后续独立视觉阶段统一处理。
- **构建与部署**：`vite.config.ts` 显式配置 `base: './'`。每完成一个子阶段必须运行类型检查、单元测试与 `npm run build` 验证零报错。

### 1.3 明确不做（本版非目标）
- 不拆分胸上沿/下沿、股四头肌各个头、肱二头肌长短头、腓肠肌/比目鱼肌等更细部位。
- 不加入体重、体脂率、身高档案或身体趋势页（不预留空页面或占位卡片）。
- 不加入组数、次数、RIR、负重或有氧配速/坡度的精细换算。
- 不提供自定义动作权重编辑器、自动训练计划、饮食建议或减重目标。

---

## 2. 肌群模型：后台 14 肌群，前台 6 区域

### 2.1 14 个训练决策肌群
`T_base` 表示肌群在 100% 标准满负荷、基准作息与饮食（`M_local = 1.0`）下恢复至 0% 所需的基础小时数（演示性启发式参数，非个体生理实测值）。

| 肌群 ID (`MuscleId`) | 中文名称 | 前台大区域 (`BodyRegion`) | SVG 视图挂载 | `T_base`（小时） |
| :--- | :--- | :--- | :--- | ---: |
| `chest` | 胸肌 | 胸 (`chest`) | 正面 | 60 |
| `front_delts` | 三角肌前束 | 肩 (`shoulders`) | 正面 | 42 |
| `side_delts` | 三角肌中束 | 肩 (`shoulders`) | **正面 & 背面肩外侧双面挂载** | 36 |
| `rear_delts` | 三角肌后束 | 肩 (`shoulders`) | 背面 | 36 |
| `lats` | 背阔肌 | 背 (`back`) | 背面 | 60 |
| `upper_back` | 上背 | 背 (`back`) | 背面 | 48 |
| `lower_back` | 下背 | 背 (`back`) | 背面 | 60 |
| `biceps` | 肱二头肌 | 手臂 (`arms`) | 正面 | 36 |
| `triceps` | 肱三头肌 | 手臂 (`arms`) | 背面 | 42 |
| `abs` | 腹肌／核心 | 核心 (`core`) | 正面 | 28 |
| `quads` | 股四头肌 | 下肢 (`legs`) | 正面 | 72 |
| `glutes` | 臀大肌 | 下肢 (`legs`) | 背面 | 66 |
| `hamstrings` | 腘绳肌 | 下肢 (`legs`) | 背面 | 66 |
| `calves` | 小腿肌群 | 下肢 (`legs`) | 背面 | 36 |

### 2.2 前台 6 大区域展示约束
- 前台 6 区域：`胸`、`肩`、`背`、`手臂`、`核心`、`下肢`。
- **禁止用大区域平均疲劳值掩盖局部状态**。
- 折叠态（区域摘要卡片）展示：**子肌群微缩状态圆点 + 瓶颈状态简述**（例如 `肩 · 前束 80% / 中束过载 / 后束 60%`，或 `背 · 下背高疲劳 / 背阔可练`），让用户无需逐个点开也能扫清瓶颈；点击区域后展开全部子肌群的详细疲劳度与双倒计时。
- SVG 组件（`src/components/BodyMapSVG.tsx`）挂载全部 14 个独立 `<g data-muscle-id="...">`，其中 `side_delts` 在正、背面肩部最外沿同步绑定同一 ID 联动着色与交互；支持鼠标悬浮、点击与键盘 Enter/Space 选择。

---

## 3. 数据契约与动作录入规则

### 3.1 全局常量与 TypeScript 契约（`src/types/myopulse.ts`）
```ts
export const TRAINABLE_FATIGUE = 10;       // 全场唯一“可训练/已就绪”阈值
export const MAX_RAW_FATIGUE = 150;        // 内部累计负荷封顶（保留超负荷积压）
export const DISPLAY_FATIGUE_CAP = 100;    // 界面展示疲劳封顶
export const EFFECTIVE_STIM_THRESHOLD = 30;// 触发局部有效刺激（用于恢复阶段判定）
export const COVERAGE_SECONDARY_THRESHOLD = 45; // 非主练肌群计入“训练覆盖”的累计负荷门槛
export const EPS = 1e-6;                   // 浮点 ceil 容差常量

export const MUSCLE_DIMINISHING_WEIGHTS = [1.0, 0.45, 0.20] as const;
export const SYSTEMIC_DIMINISHING_WEIGHTS = [1.0, 0.40, 0.20] as const;

export type BodyRegion = 'chest' | 'shoulders' | 'back' | 'arms' | 'core' | 'legs';

export type MuscleId =
  | 'chest' | 'front_delts' | 'side_delts' | 'rear_delts'
  | 'lats' | 'upper_back' | 'lower_back'
  | 'biceps' | 'triceps' | 'abs'
  | 'quads' | 'glutes' | 'hamstrings' | 'calves';

export type Intensity = 'low' | 'medium' | 'high';
export type CaloricPhase = 'deficit' | 'maintenance' | 'surplus';
export type ProteinStatus = 'low' | 'adequate' | 'high';
export type MuscleStage = 'untrained' | 'fatigued' | 'recovering' | 'golden' | 'detraining';
export type DecisionLevel = 'red' | 'yellow' | 'green';

export interface ExerciseDefinition {
  exerciseId: string;
  kind: 'exercise' | 'generic_template';
  name: string;
  aliases: string[];
  category: 'strength' | 'cardio';
  primaryWeights: Partial<Record<MuscleId, number>>;
  secondaryWeights: Partial<Record<MuscleId, number>>;
  stabilizerNotes: string[];
  systemicLoad: number;
}

export interface LoggedExercise {
  exerciseId: string;
  kind: 'exercise' | 'generic_template';
  category: 'strength' | 'cardio';
  name: string;                                      // 保存时名称快照
  intensity: Intensity;
  primaryWeights: Partial<Record<MuscleId, number>>; // 保存时主练权重快照
  secondaryWeights: Partial<Record<MuscleId, number>>; // 保存时协同权重快照
  systemicLoad: number;                              // 保存时系统负荷快照
}

export interface WorkoutSession {
  id: string;
  performedAt: number; // 训练发生 Unix 毫秒时间戳（禁止未来时间）
  createdAt: number;   // 创建时间戳
  exercises: LoggedExercise[];
  note?: string;
  schemaVersion: 3;
}

export interface LifestyleScenario {
  sleepHours: number;           // 4.0 ~ 10.0, 步长 0.5, 默认 7.5
  caloricPhase: CaloricPhase;   // 默认 'maintenance'
  proteinStatus: ProteinStatus; // 默认 'adequate'
}

export interface MuscleSimulationResult {
  muscleId: MuscleId;
  rawFatigue: number;           // 0 ~ 150
  displayFatigue: number;       // 0 ~ 100
  isOverloaded: boolean;        // rawFatigue > 100
  stage: MuscleStage;
  hoursToTrainable: number;     // 距 rawFatigue <= 10 小时数
  hoursToFullRecovery: number;  // 距 rawFatigue === 0 小时数
  hoursSinceTrained: number | null;
}
```
> 说明：`LoggedExercise` 分别保存 `primaryWeights` 与 `secondaryWeights` 快照，既保证动作库未来修改不改写历史恢复结果，也能让训练覆盖模块准确区分“主练参与”与“协同顺带”。

### 3.2 强度系数 (`I`)
- `low`（轻度 / 恢复性）：`0.60`
- `medium`（常规训练）：`0.85`
- `high`（力竭 / 大重量）：`1.00`

### 3.3 动作录入流程与混用规则
1. **日期与时间**：默认当前时间，允许补录已发生日期/时间，禁止选择未来时间。
2. **多动作录入**：支持通过名称/别名搜索或按部位筛选添加多个动作；默认同一动作在单次训练中只添加一次；统一强度默认应用到全部动作，支持单动作微调。
3. **即时动作解释**：选中动作前后均展示“主要练到 / 也会带到 / 稳定与说明（仅教育不计疲劳）”，保存前预览本次汇总负荷与潜在协同风险。
4. **粗估兜底模板（`generic_template`）混用规则**：
   - 不知道具体动作名称时可选用 6 个大区域粗估模板，界面明确标注“估算较粗”。
   - **允许 1 个力量粗估模板与任意有氧条目（`category: 'cardio'`）在同次训练中组合录入**（覆盖“力量分化 + 练后爬楼/跑步”的高频真实场景）。
   - **禁止**力量粗估模板与具体力量动作（`kind: 'exercise' && category: 'strength'`）或其他粗估模板混用。
5. **肌群点击入口**：点击人体图或 6 区域中的某个肌群时，查看该肌群详情与关联动作列表，点击动作直接带入同一套记录表单，不另写独立算法。
6. **数据备份**：提供本地 JSON 导出与导入功能，支持跨设备保存和恢复记录。

---

## 4. 核心算法：方案 A（同次训练边际递减）与情景重放

### 4.1 情景时间语义与生理倍率
睡眠、热量和蛋白质均为**全局情景假设参数**。面板必须明确展示：
> 情景推演模式：调节参数将按统一假设重演整条恢复周期，不代表修改真实历史记录。

- `F_sleep`：`<5.5h → 0.70`；`5.5～<6.5h → 0.85`；`6.5～<7.0h → 0.95`；`7.0～<8.0h → 1.00`；`8.0～9.0h → 1.12`；`>9.0h → 1.15`。
- `F_cal`：`deficit → 0.85`；`maintenance → 1.00`；`surplus → 1.15`。
- `F_pro`：`low → 0.82`；`adequate → 1.00`；`high → 1.10`。
- `M_local = clamp(F_sleep * F_cal * F_pro, 0.55, 1.35)`。
- `T_actual(m) = T_base(m) / M_local`；`effectiveRate(m) = 100 / T_actual(m)`。
- `systemicRecoveryRate = 1.8 * F_sleep * F_cal`。

### 4.2 方案 A：同次训练边际递减汇总函数
在单次 `WorkoutSession` 内，为避免多动作直接线性相加导致正常分化课瞬间过载与误报红灯，按贡献从高到低执行边际递减累加：

```ts
function diminishingSum(values: number[], weights: readonly number[]): number {
  const sorted = [...values].filter((v) => v > 0).sort((a, b) => b - a);
  return sorted.reduce((acc, val, idx) => {
    const w = idx < weights.length ? weights[idx] : weights[weights.length - 1];
    return acc + val * w;
  }, 0);
}
```

- **单肌群本 session 新增负荷**：
  1. 收集本次训练中所有对该肌群有正权重的动作贡献 `c_i = weight_i(m) * I_i * 100`（同一动作内主练与协同互斥，不可重复出现）。
  2. `sessionAddedFatigue(m) = diminishingSum(c_list, [1.0, 0.45, 0.20])`（第 1 大贡献 100%，第 2 大 45%，第 3 大及以后 20%）。
  3. 叠加并封顶：`rawFatigue[m] = min(150, max(0, rawFatigue[m]) + sessionAddedFatigue(m))`。
  4. **有效刺激判定**：若 `sessionAddedFatigue(m) >= 30`，更新 `lastEffectiveTrainedMs[m] = session.performedAt`。
- **本 session 新增系统负荷**：
  1. 收集本次训练各动作的系统负荷贡献 `s_i = ex.systemicLoad * I_i`。
  2. `sessionSystemicLoad = diminishingSum(s_list, [1.0, 0.40, 0.20])`（第 1 大 100%，第 2 大 40%，第 3 大及以后 20%）。
  3. 叠加并封顶：`systemicFatigue = min(150, max(0, systemicFatigue) + sessionSystemicLoad)`。

### 4.3 时间轴重放与浮点容差
纯函数 `simulateBodyState(workoutSessions, scenario, nowMs, deltaHours)`：
1. `targetMs = nowMs + deltaHours * 3600000`。
2. 过滤 `performedAt <= targetMs` 的 session，按 `performedAt → createdAt → id` 升序稳定排序。
3. 依次遍历：先按与上一 session 的时间差 `dt` 线性恢复所有肌群与 `systemicFatigue`（下限 0），再按第 4.2 节一次性汇总叠加本 session 负荷。
4. 最后一条 session 处理完毕后，继续恢复至 `targetMs`。
5. **浮点容差倒计时**（彻底避免 22h 被算成 23h）：
   ```ts
   export function ceilWithEps(value: number): number {
     return value <= EPS ? 0 : Math.ceil(Math.max(0, value - EPS));
   }
   ```
   - `displayFatigue[m] = Math.min(100, Math.round(rawFatigue[m]))`
   - `isOverloaded[m] = rawFatigue[m] > 100 + EPS`
   - `hoursToTrainable[m] = rawFatigue[m] <= TRAINABLE_FATIGUE + EPS ? 0 : ceilWithEps((rawFatigue[m] - TRAINABLE_FATIGUE) / effectiveRate(m))`
   - `hoursToFullRecovery[m] = rawFatigue[m] <= EPS ? 0 : ceilWithEps(rawFatigue[m] / effectiveRate(m))`
   - `hoursSinceTrained[m] = lastEffectiveTrainedMs[m] === null ? null : (targetMs - lastEffectiveTrainedMs[m]) / 3600000`

### 4.4 五态色阶（互斥完整）
按以下顺序判定：
1. `untrained`：`lastEffectiveTrainedMs === null` 且 `rawFatigue <= 10` → 文案“待激活 / 可安排训练”。
2. `fatigued`：`rawFatigue > 50` → 文案“高疲劳区 / 模型不建议高强度重练”（若 `isOverloaded` 额外标注“超负荷积压”）。
3. `recovering`：`10 < rawFatigue <= 50` → 文案“修复中 / 建议避开大重量”。
4. `golden`：`rawFatigue <= 10`、存在有效刺激记录且 `hoursSinceTrained <= T_actual + 48` → 文案“超量恢复估算窗口”。
5. `detraining`：`rawFatigue <= 10`、存在有效刺激记录且 `hoursSinceTrained > T_actual + 48` → 文案“刺激间隔较长 / 可考虑重新安排训练”。

### 4.5 系统训练准备度（Systemic Readiness）
- `sleepPenalty`：`<5.5h → 22`；`5.5～<6.5h → 12`；`>=6.5h → 0`（不随 `deltaHours` 自动衰减）。
- `readinessScore = clamp(Math.round(100 - systemicFatigue - sleepPenalty), 10, 100)`。

---

## 5. 72 小时时间推演与智能决策引擎

### 5.1 72 小时推演滑块
- 范围 `0～72h`，步长 `1h`，支持播放（80ms/步）、暂停与回到现在；`deltaHours > 0` 时顶部显示“沙盘预览：+XX 小时后的推演状态”；推演不修改原始 session 数据，且不影响历史训练覆盖结果。

### 5.2 主决策与硬门槛
`trainableMuscles = 所有 rawFatigue <= 10 的肌群`。
1. **红灯 (`red`)**：满足 `readinessScore < 55`、`sleepHours < 5.5` 或 `trainableMuscles.length === 0` 任一条件。建议优先休息或低强度活动；若因 `sleepHours < 5.5` 触发，补充提示：“当前情景假设持续睡眠不足 5.5h，调高睡眠参数可模拟补觉状态”。
2. **黄灯 (`yellow`)**：不满足红灯，且 `55 <= readinessScore < 75` 或 `5.5 <= sleepHours < 6.5`。建议保守安排、控制容量并避开极限重量。
3. **绿灯 (`green`)**：`readinessScore >= 75`、`sleepHours >= 6.5` 且存在可训练肌群。标题：“系统状态较好 — 可结合局部肌群窗口安排训练”，优先推荐 `golden`，其余按 `rawFatigue` 升序排列。

### 5.3 独立协同肌检测（适配 14 肌群）
始终独立运行，主肌群统一以 `rawFatigue <= 10` 为就绪门槛：
- **推类协同**：`chest <= 10` 且 (`triceps > 40` 或 `front_delts > 40`)。
- **拉类协同（已纳入 `upper_back`）**：
  - `lats <= 10` 且 (`biceps > 40` 或 `lower_back > 45` 或 `upper_back > 45`)；
  - 或 `upper_back <= 10` 且 (`biceps > 40` 或 `lower_back > 45` 或 `lats > 45`)。
- **下肢协同**：`quads <= 10` 且 (`calves > 45` 或 `lower_back > 45`)。
- **红灯文案铁律**：红灯状态下仅解释风险（如“同时存在协同肌疲劳，暂不建议安排推类训练”），**严禁推荐孤立夹胸等任何替代训练**；黄/绿灯时方可提示固定器械、孤立动作或顺延恢复，并提醒结合热身与主观状态。

---

## 6. 中性训练覆盖回顾

- **回顾窗口**：支持 `7 / 14 / 30` 天，默认 `14` 天；严格基于真实当前时间 `nowMs` 计算，不受 72 小时沙盘滑块 `deltaHours` 影响。
- **覆盖判定（收紧防协同误判）**：窗口内若存在任意 session 使某肌群满足以下**任一条件**，记为“已记录覆盖”：
  1. 该肌群在该 session 中作为**主练（`primaryWeights[m] > 0`）**参与；
  2. 该肌群在该 session 的汇总新增负荷 `sessionAddedFatigue(m) >= 45`。
- **文案与排版规范**：
  - 在覆盖模块顶部放置**统一中性副标题**：“仅基于最近 N 天已录入记录，未记录不代表未训练，不构成漏练或失衡判定。”
  - 具体肌群卡片采用短词标签（`近期已记录` / `近 N 天无记录` / `已暂不关注`），避免每行重复长免责句撑破排版。
  - 用户可对任意肌群标记“暂不关注”（独立持久化，只影响覆盖展示，不删除记录、不改变恢复算法）。
  - 严禁由覆盖回顾自动生成补练任务，红灯或高疲劳时严禁催练。

---

## 7. 一键演示情景与信息架构（暂不做视觉换肤）

### 7.1 任务型三视图骨架
保持朴素、清晰的功能布局，先搭好三视图导航结构（视觉皮肤留待下阶段统一打磨）：
1. **今天（恢复沙盘）**：决策处方与协同提示 + 6 区域瓶颈卡片 + 14 肌群正/背面 SVG + 72 小时推演条 + 右侧（或折叠）生活情景面板。
2. **训练记录（带日期台账）**：真实日期/时间选择 + 动作库搜索录入与主/协同说明 + 历史训练时间线（支持删除）+ 训练覆盖回顾模块 + JSON 导出/导入。
3. **模型细节（科学依据与参数）**：14 肌群实时数值表、综合恢复倍率、动作库权重透明查阅、科学文献方向与模型边界声明（明确说明文献支持变量与影响方向，具体权重/恢复小时数/边际递减系数均为工程启发式校准）。

### 7.2 评委一键示例数据（藏于顶部角落菜单）
提供“载入示例情景”下拉入口（不占满顶部主视觉），包含 3 个标准验收情景 + 清空重置：
1. **情景一（减脂熬夜 + 有氧撞车）**：`now - 18h` `generic_lower_body`(高) + `now - 4h` `cardio_stairs`(中)；睡眠 `5.0h`、热量缺口、蛋白偏低。
   - 验收：`M_local = 0.55`，准备度 `34`（红灯），`quads = 124.5`（超负荷）、`glutes = 104.0`（超负荷）、`calves = 62.75`（距可练 `35h`、完全恢复 `42h`）。
2. **情景二（隐性协同疲劳陷阱）**：`now - 20h` `generic_shoulders`(高) + `now - 16h` `generic_arms`(中)；睡眠 `7.5h`、热量维持、蛋白达标。
   - 验收：准备度 `99`（绿灯），`chest = 0`（可练），`triceps = 73.13`（高疲劳红）、`front_delts = 32.38`（修复黄），触发推类协同警示。
3. **情景三（超量恢复估算窗口）**：`now - 68h` `generic_back`(中) + `now - 52h` `generic_chest`(高)；睡眠 `8.5h`、热量盈余、蛋白充足。
   - 验收：`M_local = 1.35`，准备度 `100`（绿灯），`chest`、`lats`、`upper_back` 进入 `golden` 估算窗口。

---

## 8. 自动化与数值验收清单

所有以下算例须写入单元测试并通过：
1. **单动作卧推（`bench_press`，高）**：`chest=100`、`front_delts=55`、`triceps=60`，`systemicFatigue=30`。
2. **单动作侧平举（`lateral_raise`，高）**：`side_delts=100`，前/后束与三头均为 `0`，`systemicFatigue=10`，准备度 `90`。
3. **多动作肩部组合（同次 session：`overhead_press` 高 + `lateral_raise` 中 + `reverse_fly` 低，基准生活情景）**：
   - `front_delts = 80`，`side_delts = 103`（展示 `100` 且 `isOverloaded = true`），`rear_delts = 60`，`triceps = 60`，`upper_back = 30`（触发有效刺激，但作为非主练且 `< 45` 不计入训练覆盖）。
   - `systemicFatigue = 28.84`，准备度 `71`（黄灯）；`chest` 可练时仍触发推类协同风险。
4. **常规 3 动作练胸日（同次 session：`bench_press` + `incline_bench_press` + `chest_fly`，均为中强度）**：
   - `chest = 140.25`（展示 `100` 且超负荷），`front_delts = 79.69`，`triceps = 72.04`。
   - `systemicFatigue = 38.42`，准备度 `62`（黄灯，不会误亮红灯）。
5. **粗估 + 有氧同次混用（`generic_chest` 中 + `cardio_stairs` 中）**：允许保存；`chest=85`、`calves=55.25`、`quads=38.25`，`systemicFatigue=31.62`，准备度 `68`。
6. **边界与覆盖验收**：无训练但睡眠 `5.0h` 必亮红灯；滑块从 `0` 拖至 `72h` 历史覆盖不变；`ceilWithEps` 无浮点进位误差；`npm run build` 零错误。
