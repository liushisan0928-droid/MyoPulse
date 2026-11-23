import { MUSCLES } from '../data/muscles';
import type {
  BodySimulationResult,
  LifestyleScenario,
  MuscleId,
  MuscleSimulationResult,
  SynergyRisk,
  TrainingDecision,
  TrainingPattern,
} from '../types/myopulse';
import { exceedsThreshold, isTrainable } from './thresholds';

const SLEEP_DEFICIT_HINT = '当前情景假设持续睡眠不足 5.5h，调高睡眠参数可模拟补觉状态';

function createRisk(
  pattern: TrainingPattern,
  primaryMuscle: MuscleId,
  fatiguedMuscles: MuscleId[],
  patternLabel: string,
): SynergyRisk | null {
  if (fatiguedMuscles.length === 0) return null;
  return {
    pattern,
    primaryMuscle,
    fatiguedMuscles,
    message: `同时存在协同肌疲劳，暂不建议安排${patternLabel}训练`,
  };
}

export function detectSynergyRisks(muscles: Record<MuscleId, MuscleSimulationResult>): SynergyRisk[] {
  const raw = (id: MuscleId) => muscles[id].rawFatigue;
  const risks: (SynergyRisk | null)[] = [];

  if (isTrainable(raw('chest'))) {
    risks.push(createRisk('push', 'chest', (['triceps', 'front_delts'] as MuscleId[]).filter((id) => exceedsThreshold(raw(id), 40)), '推类'));
  }

  const pullFatigued = (['biceps', 'lower_back', 'upper_back', 'lats'] as MuscleId[]).filter((id) => {
    const threshold = id === 'biceps' ? 40 : 45;
    return exceedsThreshold(raw(id), threshold);
  });
  const latsReady = isTrainable(raw('lats'));
  const upperBackReady = isTrainable(raw('upper_back'));
  const pullTriggeredByLats = latsReady && pullFatigued.some((id) => id === 'biceps' || id === 'lower_back' || id === 'upper_back');
  const pullTriggeredByUpperBack = upperBackReady && pullFatigued.some((id) => id === 'biceps' || id === 'lower_back' || id === 'lats');
  if (pullTriggeredByLats || pullTriggeredByUpperBack) {
    const relevant = pullFatigued.filter((id) => {
      if (id === 'lats') return pullTriggeredByUpperBack;
      if (id === 'upper_back') return pullTriggeredByLats;
      return true;
    });
    risks.push(createRisk('pull', latsReady ? 'lats' : 'upper_back', relevant, '拉类'));
  }

  if (isTrainable(raw('quads'))) {
    risks.push(createRisk('lower_body', 'quads', (['calves', 'lower_back'] as MuscleId[]).filter((id) => exceedsThreshold(raw(id), 45)), '下肢'));
  }

  return risks.filter((risk): risk is SynergyRisk => risk !== null);
}

export function getTrainingDecision(
  simulation: BodySimulationResult,
  scenario: LifestyleScenario,
): TrainingDecision {
  const { muscles, readinessScore } = simulation;
  const trainableMuscles = MUSCLES.filter(({ id }) => isTrainable(muscles[id].rawFatigue)).map(({ id }) => id);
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
