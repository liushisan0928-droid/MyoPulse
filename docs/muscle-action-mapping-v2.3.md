# MyoPulse 肌群—动作映射表 v2.3（封版 · 方案 A）

> 本表是启发式工程校准参数，用于表达动作的主练、协同与系统负荷相对关系，不是肌电实测值、医学建议或个体动作评估。
> 合计：**25 个具体动作条目 + 6 个大区域粗估兜底模板 = 31 条**。

---

## 1. 读表与汇总规则

- **主练与协同**：均进入局部疲劳估算，保存记录时分别写入 `primaryWeights` 与 `secondaryWeights` 快照；同一肌群在同一动作内严禁同时出现在主练和协同。
- **稳定与说明**：仅用于用户教育展示，不计入疲劳数值。
- **强度系数 (`I`)**：低 `0.60` / 中 `0.85` / 高 `1.00`。
- **方案 A（同次训练边际递减汇总）**：
  - 同一肌群多动作贡献降序排列后，按 **`100% / 45% / 20%`**（第 3 项及以后均为 `20%`）累加，封顶 `150`。
  - 系统负荷多动作贡献降序排列后，按 **`100% / 40% / 20%`**（第 3 项及以后均为 `20%`）累加，封顶 `150`。
- **14 个合法肌群 ID**：`chest`、`front_delts`、`side_delts`、`rear_delts`、`lats`、`upper_back`、`lower_back`、`biceps`、`triceps`、`abs`、`quads`、`glutes`、`hamstrings`、`calves`。

---

## 2. 胸、肩与上肢推类（7 项）

| 动作 ID | 常见名称／别名 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 稳定与说明（不计疲劳） | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `bench_press` | 卧推、平板卧推、杠铃卧推 | `chest`: 1.00 | `front_delts`: 0.55；`triceps`: 0.60 | 上背与躯干稳定 | 30 |
| `incline_bench_press` | 上斜卧推、上斜哑铃推举 | `chest`: 1.00 | `front_delts`: 0.65；`triceps`: 0.55 | 上背与躯干稳定 | 30 |
| `chest_fly` | 夹胸、飞鸟、器械夹胸 | `chest`: 1.00 | `front_delts`: 0.20 | 肩胛稳定；拉长位离心局部负荷高、系统负荷低 | 16 |
| `overhead_press` | 推举、肩推、哑铃推举 | `front_delts`: 0.80；`side_delts`: 0.40 | `triceps`: 0.60 | 核心与上背稳定；前平面推举以前束主导 | 24 |
| `lateral_raise` | 侧平举、哑铃侧平举、绳索侧平举 | `side_delts`: 1.00 | 无 | 上斜方肌可能辅助参与，本版不另计疲劳 | 10 |
| `reverse_fly` | 反向飞鸟、俯身飞鸟、蝴蝶机反向飞鸟 | `rear_delts`: 1.00 | `upper_back`: 0.50 | 躯干稳定，动作轨迹影响上背参与 | 12 |
| `face_pull` | 面拉、绳索面拉 | `rear_delts`: 0.75；`upper_back`: 0.50 | `biceps`: 0.20 | 躯干与肩袖稳定；受肩袖限制负重低于重划船 | 14 |

---

## 3. 背部与后链（5 项）

| 动作 ID | 常见名称／别名 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 稳定与说明（不计疲劳） | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `lat_pulldown` | 高位下拉、滑轮下拉 | `lats`: 1.00 | `biceps`: 0.60；`rear_delts`: 0.40；`upper_back`: 0.35 | 核心与下背稳定 | 30 |
| `pull_up` | 引体向上、辅助引体 | `lats`: 1.00 | `biceps`: 0.65；`rear_delts`: 0.45；`upper_back`: 0.40 | 核心与下背稳定；辅助重量未单独建模 | 35 |
| `seated_row` | 坐姿划船、器械划船 | `lats`: 0.70；`upper_back`: 0.85 | `biceps`: 0.50；`rear_delts`: 0.45；`lower_back`: 0.20 | 握距与躯干角度会改变背阔/上背侧重 | 32 |
| `deadlift` | 硬拉、传统硬拉 | `hamstrings`: 0.90；`glutes`: 0.90；`lower_back`: 0.95 | `lats`: 0.45；`upper_back`: 0.35 | 核心与握力稳定 | 50 |
| `back_extension` | 背伸、山羊挺身、罗马椅挺身 | `lower_back`: 1.00 | `glutes`: 0.55；`hamstrings`: 0.45 | 幅度与负重未细分 | 18 |

---

## 4. 下肢（7 项）

| 动作 ID | 常见名称／别名 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 稳定与说明（不计疲劳） | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `squat` | 深蹲、杠铃深蹲、哈克深蹲 | `quads`: 1.00；`glutes`: 0.85 | `lower_back`: 0.50；`hamstrings`: 0.30；`calves`: 0.15 | 腘绳肌在深蹲中多呈近似等长稳定，协同权重已相对下调 | 48 |
| `leg_press` | 腿举、倒蹬 | `quads`: 1.00；`glutes`: 0.65 | `hamstrings`: 0.35；`calves`: 0.20 | 脚位高低会影响臀/股四侧重 | 38 |
| `leg_extension` | 坐姿腿屈伸、腿屈伸 | `quads`: 1.00 | 无 | 髋部与躯干稳定；补齐下肢孤立前链动作 | 16 |
| `romanian_deadlift` | 罗马尼亚硬拉、RDL | `hamstrings`: 1.00；`glutes`: 0.75 | `lower_back`: 0.60 | 上背等长稳定 | 38 |
| `hip_thrust` | 臀推、臀桥 | `glutes`: 1.00 | `hamstrings`: 0.40；`lower_back`: 0.15 | 躯干稳定 | 28 |
| `leg_curl` | 腿弯举、俯卧腿弯举、坐姿腿弯举 | `hamstrings`: 1.00 | `calves`: 0.15 | 器械形式未细分 | 16 |
| `calf_raise` | 提踵、站姿提踵、坐姿提踵 | `calves`: 1.00 | 无 | 腓肠肌与比目鱼肌暂不细分 | 10 |

---

## 5. 手臂与核心（3 项）

| 动作 ID | 常见名称／别名 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 稳定与说明（不计疲劳） | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `biceps_curl` | 弯举、哑铃弯举、杠铃弯举 | `biceps`: 1.00 | 无 | 前臂与肩带稳定 | 12 |
| `triceps_pressdown` | 绳索下压、三头下压、臂屈伸 | `triceps`: 1.00 | 无 | 肩带与躯干稳定 | 12 |
| `crunch` | 卷腹、仰卧卷腹、绳索卷腹 | `abs`: 0.95 | 无 | 颈部与髋屈肌不另计疲劳 | 10 |

---

## 6. 有氧情景（3 项）

| 动作 ID | 常见名称／别名 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 稳定与说明（不计疲劳） | 基础系统负荷 |
| :--- | :--- | :--- | :--- | :--- | ---: |
| `cardio_stairs` | 爬楼机、爬坡 30min+ | `calves`: 0.65；`quads`: 0.45 | `glutes`: 0.40；`hamstrings`: 0.25 | 速度、坡度与时长未细分 | 18 |
| `cardio_run` | 户外跑步 5km+、跑步机跑步 | `calves`: 0.75 | `hamstrings`: 0.40；`quads`: 0.35；`glutes`: 0.25 | 配速与地形未细分 | 20 |
| `cardio_walk` | 低强度慢走、椭圆机低强度情景 | `calves`: 0.20；`quads`: 0.15 | 无 | 仅限低强度下肢有氧，不包含划船机 | 5 |

---

## 7. 大区域粗估兜底模板（6 项，`kind: 'generic_template'`）

界面必须标注“估算较粗”。允许与任意有氧条目同次录入，禁止与具体力量动作或其他粗估模板混用。

| 模板 ID | 展示名称 | 主练权重 (`primaryWeights`) | 协同权重 (`secondaryWeights`) | 基础系统负荷 |
| :--- | :--- | :--- | :--- | ---: |
| `generic_chest` | 胸部综合训练（粗估） | `chest`: 1.00 | `front_delts`: 0.55；`triceps`: 0.60 | 30 |
| `generic_shoulders` | 肩部综合训练（粗估） | `front_delts`: 0.80；`side_delts`: 0.70；`rear_delts`: 0.60 | `triceps`: 0.40；`upper_back`: 0.25 | 24 |
| `generic_back` | 背部综合训练（粗估） | `lats`: 0.80；`upper_back`: 0.70 | `biceps`: 0.55；`rear_delts`: 0.40；`lower_back`: 0.30 | 35 |
| `generic_lower_body` | 下肢综合训练（粗估） | `quads`: 1.00；`glutes`: 0.85 | `hamstrings`: 0.70；`lower_back`: 0.50；`calves`: 0.35 | 48 |
| `generic_arms` | 手臂综合训练（粗估） | `biceps`: 0.95；`triceps`: 0.95 | 无 | 15 |
| `generic_core` | 核心综合训练（粗估） | `abs`: 0.95 | 无 | 10 |

---

## 8. 方案 A 复算验收例（基准情景：睡眠 7.5h / 维持 / 蛋白达标，deltaHours = 0）

### 8.1 多动作肩部组合
同一 session：`overhead_press`(高) + `lateral_raise`(中) + `reverse_fly`(低)

| 指标 | 方案 A 计算过程 | 预期结果 |
| :--- | :--- | ---: |
| `front_delts` | `0.80 × 1.00 × 100` | **80** |
| `side_delts` | 降序 `[85, 40]` → `85 × 1.00 + 40 × 0.45` | **103**（展示 100，超负荷） |
| `rear_delts` | `1.00 × 0.60 × 100` | **60** |
| `triceps` | `0.60 × 1.00 × 100` | **60** |
| `upper_back` | `0.50 × 0.60 × 100` | **30**（有效刺激，非主练且 <45 不计覆盖） |
| `systemicFatigue` | 降序 `[24, 8.5, 7.2]` → `24 + 8.5×0.40 + 7.2×0.20` | **28.84** |
| `readinessScore` | `round(100 - 28.84)` | **71**（黄灯） |

### 8.2 常规 3 动作练胸日
同一 session：`bench_press`(中) + `incline_bench_press`(中) + `chest_fly`(中)

| 指标 | 方案 A 计算过程 | 预期结果 |
| :--- | :--- | ---: |
| `chest` | `[85, 85, 85]` → `85 × (1 + 0.45 + 0.20)` | **140.25**（展示 100，超负荷） |
| `front_delts` | `[55.25, 46.75, 17]` → `55.25 + 46.75×0.45 + 17×0.20` | **79.69** |
| `triceps` | `[51, 46.75]` → `51 + 46.75×0.45` | **72.04** |
| `systemicFatigue` | `[25.5, 25.5, 13.6]` → `25.5 + 25.5×0.40 + 13.6×0.20` | **38.42** |
| `readinessScore` | `round(100 - 38.42)` | **62**（黄灯） |
