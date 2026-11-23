import { MUSCLES } from '../data/myopulse';
import {
  TRAINABLE_FATIGUE,
  type LegacyBodySimulationResult,
  type LegacyMuscleId,
  type LegacyMuscleSimulationResult,
  type LifestyleScenario,
  type SynergyRisk,
  type TrainingDecision,
  type TrainingPattern,
} from '../types/myopulse';

const SLEEP_DEFICIT_HINT = '当前情景假设持续睡眠不足 5.5h，调高睡眠参数可模拟补觉状态';

function createSynergyRisk(
  pattern: TrainingPattern,
  primaryMuscle: LegacyMuscleId,
  fatiguedMuscles: LegacyMuscleId[],
  patternLabel: string,
  muscles: Record<LegacyMuscleId, LegacyMuscleSimulationResult>,
): SynergyRisk | null {
  if (muscles[primaryMuscle].rawFatigue > TRAINABLE_FATIGUE || fatiguedMuscles.length === 0) {
    return null;
  }

  return {
    pattern,
    primaryMuscle,
    fatiguedMuscles,
    message: `同时存在协同肌疲劳，暂不建议安排${patternLabel}训练`,
  };
}

export function detectSynergyRisks(
  muscles: Record<LegacyMuscleId, LegacyMuscleSimulationResult>,
): SynergyRisk[] {
  const raw = (muscleId: LegacyMuscleId) => muscles[muscleId].rawFatigue;
  const risks = [
    createSynergyRisk(
      'push',
      'chest',
      (['triceps', 'front_delts'] as LegacyMuscleId[]).filter((id) => raw(id) > 40),
      '推类',
      muscles,
    ),
    createSynergyRisk(
      'pull',
      'lats',
      (['biceps', 'lower_back'] as LegacyMuscleId[]).filter((id) => raw(id) > (id === 'lower_back' ? 45 : 40)),
      '拉类',
      muscles,
    ),
    createSynergyRisk(
      'lower_body',
      'quads',
      (['calves', 'lower_back'] as LegacyMuscleId[]).filter((id) => raw(id) > 45),
      '下肢',
      muscles,
    ),
  ];

  return risks.filter((risk): risk is SynergyRisk => risk !== null);
}

export function getTrainingDecision(
  simulation: LegacyBodySimulationResult,
  scenario: LifestyleScenario,
): TrainingDecision {
  const { muscles, readinessScore } = simulation;
  const trainableMuscles = MUSCLES
    .filter(({ id }) => muscles[id].rawFatigue <= TRAINABLE_FATIGUE)
    .map(({ id }) => id);
  const synergyRisks = detectSynergyRisks(muscles);
  const hasSystemicRedFlag = readinessScore < 55 || scenario.sleepHours < 5.5;

  if (hasSystemicRedFlag || trainableMuscles.length === 0) {
    return {
      level: 'red',
      title: hasSystemicRedFlag ? '系统疲劳或睡眠不足预警' : '全身肌群处于修复期',
      recommendation: scenario.sleepHours < 5.5
        ? `优先休息或低强度活动；${SLEEP_DEFICIT_HINT}`
        : '优先休息或低强度活动',
      trainableMuscles,
      recommendedMuscles: [],
      synergyRisks,
      alternativeSuggestions: [],
    };
  }

  if (readinessScore < 75 || scenario.sleepHours < 6.5) {
    return {
      level: 'yellow',
      title: '恢复状态一般 — 建议保守安排',
      recommendation: '控制训练容量并避开极限重量，结合热身和主观状态判断',
      trainableMuscles,
      recommendedMuscles: [],
      synergyRisks,
      alternativeSuggestions: [],
    };
  }

  const muscleOrder = new Map(MUSCLES.map(({ id }, index) => [id, index]));
  const recommendedMuscles = [...trainableMuscles].sort((a, b) => {
    const goldenDifference = Number(muscles[b].stage === 'golden') - Number(muscles[a].stage === 'golden');
    return goldenDifference
      || muscles[a].rawFatigue - muscles[b].rawFatigue
      || (muscleOrder.get(a) ?? 0) - (muscleOrder.get(b) ?? 0);
  });

  return {
    level: 'green',
    title: '系统状态较好 — 可结合局部肌群窗口安排训练',
    recommendation: '优先选择超量恢复估算窗口中的肌群，并结合热身和主观状态判断',
    trainableMuscles,
    recommendedMuscles,
    synergyRisks,
    alternativeSuggestions: [],
  };
}
