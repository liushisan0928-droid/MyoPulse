# MyoPulse — 肌肉恢复与训练决策沙盘（PRD & 算法说明书 v2.2 封版）

## 1. 产品定位与工程铁律

### 1.1 产品定位

一款面向力量与有氧混合训练者的**纯前端人体恢复情景推演沙盘**。通过主/协同肌疲劳传导、局部肌群与**系统训练准备度（Systemic Readiness）**双轨模型、情景时间轴重放及 72 小时动态推演滑块，将 12 个主要训练肌群的疲劳与估算恢复窗口可视化，辅助用户比较训练与休息安排。

本产品是启发式情景推演工具，不是经过个体标定的生理测量工具，不提供医疗诊断，也不承诺精确预测真实恢复时间。

### 1.2 技术栈与部署约束

- **运行架构**：纯前端单页应用（SPA），不引入后端服务、数据库、账号登录或外部 API 请求。
- **技术栈**：React 18 + Vite + TypeScript + Tailwind CSS + `lucide-react`。
- **人体图**：不使用第三方解剖库；正/背面肌肉图采用自研模块化 SVG 组件。
- **唯一数据源**：所有肌群状态、双倒计时与系统准备度均由 `(workoutLogs, lifestyleScenario, nowTimestamp, deltaHours)` 经纯函数实时推导。
- **本地持久化**：`workoutLogs` 与 `lifestyleScenario` 保存至 `localStorage`，key 前缀统一为 `myopulse_v22_`。
- **视觉风格**：暗黑科技体征监测风。背景 `#0B0F19`、卡片 `#131A2A`、边框 `#1E293B`，使用荧光绿、琥珀黄、警示红表达状态；桌面端三栏布局，移动端垂直自适应。
- **部署**：`vite.config.ts` 显式配置 `base: './'`。每个开发阶段完成后必须运行 `npm run build`，确保 TypeScript 与 Vite 构建通过。

---

## 2. 12 个主要训练肌群与 SVG 规范

### 2.1 基础参数

`T_base` 表示肌群在 100% 标准满负荷、基准作息与饮食（`M_local = 1.0`）下恢复至 0% 所需的基础小时数。该数值是演示性模型参数，不是个体生理测量值。

| 肌群 ID | 中文名称 | 分类 | `T_base`（小时） | 视图 |
| :--- | :--- | :--- | ---: | :--- |
| `chest` | 胸肌 | 大肌群 | 60 | 正面 |
| `front_delts` | 三角肌前/中束 | 小肌群 | 42 | 正面 |
| `biceps` | 肱二头肌 | 小肌群 | 36 | 正面 |
| `abs` | 腹肌 / 核心 | 小肌群 | 28 | 正面 |
| `quads` | 股四头肌 | 大肌群 | 72 | 正面 |
| `lats` | 背阔肌 / 上背 | 大肌群 | 60 | 背面 |
| `lower_back` | 下背 / 竖脊肌 | 核心大肌群 | 60 | 背面 |
| `rear_delts` | 三角肌后束 | 小肌群 | 36 | 背面 |
| `triceps` | 肱三头肌 | 小肌群 | 42 | 背面 |
| `glutes` | 臀大肌 | 大肌群 | 66 | 背面 |
| `hamstrings` | 腘绳肌 | 大肌群 | 66 | 背面 |
| `calves` | 小腿肌群 | 小肌群 | 36 | 背面 |

### 2.2 模块化 SVG 规范

- 组件：`src/components/BodyMapSVG.tsx`，正/背面并排渲染，建议 `viewBox="0 0 240 480"`。
- 底图使用低饱和深灰蓝；12 个肌群分别封装为 `<g data-muscle-id="...">`，左右对称部位同组联动。
- 每个肌群支持悬浮、点击和键盘 Enter/Space 选择；点击热区清晰，不依赖文字标签定位。
- 超量恢复估算窗口使用柔和微光；`rawFatigue > 100` 时增加深红描边和“超负荷积压”标记。
- 动画只服务于状态表达，不得影响点击和布局。

---

## 3. 数据契约与训练权重

### 3.1 全局常量与类型

```ts
export const TRAINABLE_FATIGUE = 10;
export const MAX_RAW_FATIGUE = 150;
export const DISPLAY_FATIGUE_CAP = 100;

export type MuscleId =
  | 'chest' | 'front_delts' | 'biceps' | 'abs' | 'quads'
  | 'lats' | 'lower_back' | 'rear_delts' | 'triceps'
  | 'glutes' | 'hamstrings' | 'calves';

export type Intensity = 'low' | 'medium' | 'high';
export type CaloricPhase = 'deficit' | 'maintenance' | 'surplus';
export type ProteinStatus = 'low' | 'adequate' | 'high';
export type MuscleStage = 'untrained' | 'fatigued' | 'recovering' | 'golden' | 'detraining';
export type DecisionLevel = 'red' | 'yellow' | 'green';

export interface WorkoutLog {
  id: string;
  templateId: string;
  name: string;
  category: 'strength' | 'cardio' | 'single';
  intensity: Intensity;
  timestamp: number;
  muscleWeights: Partial<Record<MuscleId, number>>;
  systemicLoad: number;
}

export interface LifestyleScenario {
  sleepHours: number;
  caloricPhase: CaloricPhase;
  proteinStatus: ProteinStatus;
}

export interface MuscleSimulationResult {
  muscleId: MuscleId;
  rawFatigue: number;          // 内部累计负荷估值，0～150
  displayFatigue: number;      // 界面展示疲劳，0～100
  isOverloaded: boolean;
  stage: MuscleStage;
  hoursToTrainable: number;
  hoursToFullRecovery: number;
  hoursSinceTrained: number | null;
}
```

`MAX_RAW_FATIGUE = 150` 用于保留一定超负荷积压并限制极端输入；它不是“无限重复训练也不会丢失负荷”的承诺。

### 3.2 强度系数

- `low`：0.60，轻度/恢复性。
- `medium`：0.85，常规训练。
- `high`：1.00，力竭/大重量。

### 3.3 动作模板

| `templateId` | 动作名称 | 类别 | 主练肌群权重 | 协同肌群权重 | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `push_chest` | 推胸训练（卧推/推举） | 力量 | `chest`: 1.00 | `front_delts`: 0.55；`triceps`: 0.60 | 30 |
| `pull_back` | 练背训练（引体/划船） | 力量 | `lats`: 1.00 | `biceps`: 0.60；`rear_delts`: 0.50；`lower_back`: 0.40 | 35 |
| `shoulders` | 肩部专项（推举/侧平举） | 力量 | `front_delts`: 1.00；`rear_delts`: 0.75 | `triceps`: 0.40 | 22 |
| `legs_squat` | 下肢深蹲日（深蹲/腿举） | 力量 | `quads`: 1.00；`glutes`: 0.85 | `hamstrings`: 0.70；`lower_back`: 0.50；`calves`: 0.35 | 48 |
| `deadlift_post` | 硬拉 / 后链日 | 力量 | `hamstrings`: 0.90；`glutes`: 0.90；`lower_back`: 0.95 | `lats`: 0.45 | 50 |
| `arms_super` | 手臂专项（二三头超级组） | 力量 | `biceps`: 0.95；`triceps`: 0.95 | 无 | 15 |
| `core_abs` | 核心腹肌训练 | 力量 | `abs`: 0.95 | 无 | 10 |
| `cardio_stairs` | 爬楼机 / 爬坡 30min+ | 有氧 | `calves`: 0.65；`quads`: 0.45 | `glutes`: 0.40；`hamstrings`: 0.25 | 18 |
| `cardio_run` | 户外跑步 5km+ | 有氧 | `calves`: 0.75 | `hamstrings`: 0.40；`quads`: 0.35；`glutes`: 0.25 | 20 |
| `cardio_walk` | 低强度慢走 / 划船机 | 有氧 | `calves`: 0.20；`quads`: 0.15 | 无 | 5 |

这些模板代表标准化训练情景，尚未显式建模组数、次数、RIR、离心占比和个体训练经验。

### 3.4 单肌群补录

点击肌群可查看状态、展示疲劳、距可练时间、距完全恢复时间及最近相关日志。通过“快速标记该肌群刚练完”写入 `category: 'single'`、权重 1.00、`systemicLoad: 12` 的正常训练日志，不允许绕过日志直接修改状态。

---

## 4. 核心算法：统一情景重放与双轨恢复

### 4.1 时间语义

睡眠、热量和蛋白质是**全局情景假设参数**。调节任一参数后，系统使用新参数重放整条时间轴，表示“若本周期始终保持该作息与饮食，当前与未来的估算状态如何”。

右侧面板必须显示：

> 情景推演模式：调节参数将按统一假设重演整条恢复周期，不代表修改真实历史记录。

### 4.2 修正倍率

- `F_sleep`：`<5.5h → 0.70`；`5.5～<6.5h → 0.85`；`6.5～<7h → 0.95`；`7～<8h → 1.00`；`8～9h → 1.12`；`>9h → 1.15`。
- `F_cal`：`deficit → 0.85`；`maintenance → 1.00`；`surplus → 1.15`。
- `F_pro`：`low → 0.82`；`adequate → 1.00`；`high → 1.10`。
- `M_local = clamp(F_sleep × F_cal × F_pro, 0.55, 1.35)`。
- `T_actual(m) = T_base(m) / M_local`。
- `effectiveRate(m) = 100 / T_actual(m)`。
- `systemicRecoveryRate = 1.8 × F_sleep × F_cal`。

### 4.3 时间轴重放

纯函数：`simulateBodyState(workoutLogs, scenario, nowMs, deltaHours)`。

1. `targetMs = nowMs + deltaHours × 3600000`。
2. 初始化所有肌群 `rawFatigue = 0`、`lastEffectiveTrainedMs = null`，系统疲劳 `systemicFatigue = 0`。
3. 筛选 `timestamp <= targetMs` 的日志并按时间升序排列。
4. 遍历日志：先按与上一条日志的小时间隔恢复，再叠加本条训练负荷。
5. 单肌群新增负荷：`addedFatigue = weight × I × 100`；`rawFatigue = min(150, max(0, rawFatigue) + addedFatigue)`。
6. 当 `addedFatigue >= 30` 时，将该肌群 `lastEffectiveTrainedMs` 更新为本条日志时间。
7. 系统负荷：`systemicFatigue = min(150, systemicFatigue + systemicLoad × I)`；间隔恢复使用 `max(0, systemicFatigue - systemicRecoveryRate × dt)`。
8. 最后一条日志处理完毕后，继续恢复至 `targetMs`。
9. 派生字段：
   - `displayFatigue = min(100, round(rawFatigue))`。
   - `isOverloaded = rawFatigue > 100`。
   - `hoursToTrainable = rawFatigue <= 10 ? 0 : ceil((rawFatigue - 10) / effectiveRate)`。
   - `hoursToFullRecovery = rawFatigue <= 0 ? 0 : ceil(rawFatigue / effectiveRate)`。
   - `hoursSinceTrained = (targetMs - lastEffectiveTrainedMs) / 3600000`，无有效刺激时为 `null`。

恢复采用线性数学抽象，便于解释和计算倒计时，不代表真实生理恢复全程呈线性变化。

### 4.4 五态色阶

按以下顺序判定，保证互斥且完整：

1. `untrained`：无有效训练时间且 `rawFatigue <= 10`，低饱和浅绿，文案“待激活 / 可安排训练”。
2. `fatigued`：`rawFatigue > 50`，警示红，文案“高疲劳区 / 模型不建议高强度重练”。
3. `recovering`：`10 < rawFatigue <= 50`，琥珀黄，文案“修复中 / 建议避开大重量”。
4. `golden`：`rawFatigue <= 10`、存在有效训练时间且 `hoursSinceTrained <= T_actual + 48`，荧光绿，文案“超量恢复估算窗口”。
5. `detraining`：`rawFatigue <= 10`、存在有效训练时间且 `hoursSinceTrained > T_actual + 48`，灰蓝，文案“刺激间隔较长 / 可考虑重新安排训练”。

### 4.5 系统训练准备度

`systemicFatigue` 是训练负荷形成的系统疲劳估值，不是对中枢神经驱动或自主神经功能的直接测量。

持续睡眠不足情景惩罚：

- `sleepHours < 5.5`：`sleepPenalty = 22`。
- `5.5 <= sleepHours < 6.5`：`sleepPenalty = 12`。
- `sleepHours >= 6.5`：`sleepPenalty = 0`。

由于睡眠被定义为整个情景周期保持不变的假设，**惩罚不随 `deltaHours` 自动衰减**。用户需要模拟补觉时，应主动调整睡眠参数生成新情景。

`readinessScore = clamp(round(100 - systemicFatigue - sleepPenalty), 10, 100)`。

---

## 5. 72 小时时间推演

- 滑块范围 `0～72h`，步长 `1h`，标注现在、+12h、+24h、+48h、+72h。
- 播放时每 80ms 增加 1h，到 72h 自动停止；支持暂停与回到现在。
- `deltaHours > 0` 时显示“沙盘预览：+XX 小时后的推演状态”。
- 切换场景或重置时停止播放并归零。
- 推演只产生派生状态，不修改原始训练日志。

---

## 6. 智能决策引擎

`trainableMuscles` 为所有 `rawFatigue <= 10` 的肌群。

### 6.1 主决策

按优先级判定：

1. **红灯**：满足任一条件：`readinessScore < 55`、`sleepHours < 5.5`、无可训练肌群。标题根据原因显示“系统疲劳或睡眠不足预警”或“全身肌群处于修复期”，建议优先休息或低强度活动。
2. **黄灯**：不满足红灯，且 `55 <= readinessScore < 75` 或 `5.5 <= sleepHours < 6.5`。建议保守安排、控制训练容量并避开极限重量。
3. **绿灯**：`readinessScore >= 75`、`sleepHours >= 6.5` 且存在可训练肌群。标题“系统状态较好 — 可结合局部肌群窗口安排训练”。优先推荐 `golden`，其余按 `rawFatigue` 升序排列。

### 6.2 独立协同肌检测

以下检测始终运行，主肌群统一使用 `rawFatigue <= 10` 作为就绪条件：

- 推类：胸肌就绪，且三头肌 >40 或肩前束 >40。
- 拉类：背阔肌就绪，且二头肌 >40 或下背 >45。
- 下肢：股四头肌就绪，且小腿 >45 或下背 >45。

**红灯时只解释风险**，例如“同时存在协同肌疲劳，暂不建议安排推类训练”，不得再推荐孤立夹胸等替代训练。黄/绿灯时可提供固定器械、孤立动作或顺延恢复等保守备选，并提醒结合热身和主观状态。

---

## 7. 一键演示场景与数值验收

### 场景一：减脂熬夜 + 有氧撞车

- 日志：`now - 18h` 深蹲日（高）+ `now - 4h` 爬楼机（中）。
- 情景：睡眠 5h、热量缺口、蛋白质偏低。
- 验收：`M_local = 0.55`；系统准备度约 34；股四头肌 `rawFatigue = 124.5` 并显示超负荷积压；小腿约 62.75%，距可练 35h、完全恢复 42h。

### 场景二：隐性协同疲劳陷阱

- 日志：`now - 20h` 肩部专项（高）+ `now - 16h` 手臂专项（中）。
- 情景：睡眠 7.5h、热量维持、蛋白质达标。
- 验收：系统准备度 100；胸肌可练；肩前束约 52.38%，三头肌约 73.13%，均为红色并触发推类协同警示。

### 场景三：超量恢复估算窗口

- 日志：`now - 68h` 练背（中）+ `now - 52h` 推胸（高）。
- 情景：睡眠 8.5h、热量盈余、蛋白质充足。
- 验收：`M_local = 1.35`；系统准备度 100；胸肌和背阔肌进入绿色估算窗口。

---

## 8. 页面布局与科学说明

### 8.1 页面布局

- **顶部**：品牌、三个场景按钮、重置、科学说明入口、主决策横幅与协同提示。
- **左侧**：训练时间、强度、动作模板和可删除日志。
- **中间**：正/背面 SVG、五态图例、肌群详情、72 小时滑块与播放控制。
- **右侧**：系统准备度、恢复倍率、睡眠/热量/蛋白质面板及全局情景时间语义说明。

### 8.2 科学依据与模型边界弹窗

弹窗至少包含：

1. **参考方向**：ACSM 2009 抗阻训练立场声明、NSCA《Essentials of Strength Training and Conditioning》、Banister Impulse-Response 模型、Wilson 等 2012 同期训练荟萃分析，以及睡眠、蛋白质与疲劳相关研究。
2. **引用要求**：公开展示前逐条核验完整篇名、作者、年份、期刊/版本及 DOI 或链接；每条文献注明支持的变量或影响方向，不用机构名称代替完整出处。
3. **证据边界**：参考文献用于支持变量选择与影响方向，不为具体系数、权重和恢复小时数提供直接数值依据。
4. **模型简化**：线性恢复、标准训练模板、三档强度和全局生活参数均为可解释性抽象；DOMS、力量表现和组织修复并不同步。
5. **术语边界**：系统训练准备度是启发式综合评分，不直接测量中枢、外周神经肌肉或自主神经功能。HRV 等指标不能单独代表完整恢复状态。
6. **使用声明**：本工具不替代个体化体能测试、医疗诊断或专业训练指导；实际训练应结合热身反馈、主观疲劳和异常情况综合判断。

---

## 9. 分阶段验收

### 阶段 2：最小骨架

- 浏览器打开无白屏、无控制台报错。
- 正/背面 12 肌群 SVG 正常渲染。
- 点击“记录推胸 · 高强度”后，胸肌从 0 变为 100、肩前束变为 55、三头肌变为 60，对应区域同时准确变色。
- 刷新后日志与状态保留；重置后恢复初始状态。
- 本阶段不加入 72 小时动画、完整处方和场景预设。

### 后续阶段

依次接入生活参数与完整沙盘、三场景、响应式与视觉抛光，最后部署和发布。任何阶段不得以牺牲日志纯函数推导和数值验收为代价增加视觉效果。
