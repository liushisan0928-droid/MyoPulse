import { useState } from 'react';
import { ChevronDown, ChevronRight, PenLine } from 'lucide-react';
import { BODY_REGIONS, MUSCLE_BY_ID } from '../data/muscles';
import type { BodyRegion, MuscleId, MuscleSimulationResult } from '../types/myopulse';
import { SHORT_MUSCLE_NAMES, STAGE_LABELS, STAGE_TEXT_COLORS, stageDotStyle } from './labels';

interface RegionCardsProps {
  results: Record<MuscleId, MuscleSimulationResult>;
  onRecordMuscle: (muscleId: MuscleId) => void;
}

function bottleneckSummary(muscleIds: MuscleId[], results: Record<MuscleId, MuscleSimulationResult>): string {
  const single = muscleIds.length === 1;
  return [...muscleIds]
    .sort((a, b) => results[b].rawFatigue - results[a].rawFatigue)
    .map((id) => {
      const result = results[id];
      const core = result.isOverloaded ? '过载' : `${result.displayFatigue}%`;
      return single ? core : `${SHORT_MUSCLE_NAMES[id]} ${core}`;
    })
    .join(' / ');
}

/** 区域瓶颈索引：不展示区域平均值；折叠态 = 圆点 + 瓶颈简述，展开带过渡。 */
export default function RegionCards({ results, onRecordMuscle }: RegionCardsProps) {
  const [expanded, setExpanded] = useState<BodyRegion | null>(null);

  return (
    <section aria-label="六大区域瓶颈">
      <h3 className="serif hairline-ink-b pb-2 text-[22px] t1">区域瓶颈 <span className="ml-1 align-middle text-[10px] font-sans t3">只锚定最疲劳子肌群</span></h3>
      <ul>
        {BODY_REGIONS.map((region) => {
          const isOpen = expanded === region.id;
          const worst = [...region.muscleIds].sort((a, b) => results[b].rawFatigue - results[a].rawFatigue)[0];
          const worstResult = results[worst];
          return (
            <li key={region.id} className="hairline-soft-b">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : region.id)}
                className="flex w-full flex-wrap items-center gap-2.5 py-2.5 text-left"
              >
                <span
                  className="h-[7px] w-[7px] shrink-0 rounded-full"
                  style={stageDotStyle(worstResult.stage)}
                  aria-hidden="true"
                />
                <span className="serif text-[19px] t1">{region.name}</span>
                <span className="flex-1 text-xs t2">{bottleneckSummary(region.muscleIds, results)}</span>
                <span className="mono text-[11px] t3">
                  {worstResult.hoursToTrainable === 0 ? '可练' : `${worstResult.hoursToTrainable}h`}
                </span>
                {isOpen
                  ? <ChevronDown size={13} className="t3" aria-hidden="true" />
                  : <ChevronRight size={13} className="t3" aria-hidden="true" />}
              </button>

              <div className={`expand-rows ${isOpen ? 'open' : ''}`}>
                <div>
                  <ul className="pb-2 pl-4">
                    {region.muscleIds.map((id) => {
                      const result = results[id];
                      return (
                        <li key={id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-line/60 py-2 text-[11px]">
                          <span
                            className="h-[6px] w-[6px] shrink-0 rounded-full"
                            style={stageDotStyle(result.stage)}
                            aria-hidden="true"
                          />
                          <span className="t1">{MUSCLE_BY_ID[id].name}</span>
                          <span className={STAGE_TEXT_COLORS[result.stage]}>{STAGE_LABELS[result.stage]}</span>
                          {result.isOverloaded && <span className="text-[#A84B3F]">超负荷积压</span>}
                          <span className="mono t2">{result.displayFatigue}%</span>
                          <span className="mono t3">{result.hoursToTrainable === 0 ? '可练' : `${result.hoursToTrainable}h`}</span>
                          <span className="mono t3">全恢复 {result.hoursToFullRecovery === 0 ? '完成' : `${result.hoursToFullRecovery}h`}</span>
                          <button
                            type="button"
                            onClick={() => onRecordMuscle(id)}
                            className="ml-auto flex items-center gap-1 text-[#1B3449] hover:underline"
                          >
                            <PenLine size={11} aria-hidden="true" />
                            记录此部位
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}