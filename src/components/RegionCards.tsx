import { useState } from 'react';
import { ChevronDown, ChevronRight, PenLine } from 'lucide-react';
import { BODY_REGIONS, MUSCLE_BY_ID } from '../data/muscles';
import type { BodyRegion, MuscleId, MuscleSimulationResult } from '../types/myopulse';
import { SHORT_MUSCLE_NAMES, STAGE_DOT_COLORS, STAGE_LABELS, STAGE_TEXT_COLORS } from './labels';

interface RegionCardsProps {
  results: Record<MuscleId, MuscleSimulationResult>;
  onRecordMuscle: (muscleId: MuscleId) => void;
}

function bottleneckSummary(muscleIds: MuscleId[], results: Record<MuscleId, MuscleSimulationResult>): string {
  return [...muscleIds]
    .sort((a, b) => results[b].rawFatigue - results[a].rawFatigue)
    .map((id) => {
      const result = results[id];
      const name = SHORT_MUSCLE_NAMES[id];
      return result.isOverloaded ? `${name}过载` : `${name} ${result.displayFatigue}%`;
    })
    .join(' / ');
}

/** 前台 6 大区域瓶颈卡片：不展示区域平均值；折叠态 = 子肌群圆点 + 瓶颈简述。 */
export default function RegionCards({ results, onRecordMuscle }: RegionCardsProps) {
  const [expanded, setExpanded] = useState<BodyRegion | null>(null);

  return (
    <section aria-label="六大区域瓶颈" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {BODY_REGIONS.map((region) => {
        const isOpen = expanded === region.id;
        return (
          <div key={region.id} className="panel p-3.5">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setExpanded(isOpen ? null : region.id)}
              className="flex w-full items-center gap-2 text-left"
            >
              {isOpen
                ? <ChevronDown size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                : <ChevronRight size={14} className="shrink-0 text-slate-500" aria-hidden="true" />}
              <span className="text-sm font-semibold text-slate-100">{region.name}</span>
              <span className="ml-auto flex items-center gap-1" aria-hidden="true">
                {region.muscleIds.map((id) => (
                  <span
                    key={id}
                    title={`${MUSCLE_BY_ID[id].name}：${STAGE_LABELS[results[id].stage]} ${results[id].displayFatigue}%`}
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: STAGE_DOT_COLORS[results[id].stage] }}
                  />
                ))}
              </span>
            </button>
            <p className="mt-1.5 pl-6 text-[11px] leading-relaxed text-slate-400">
              {bottleneckSummary(region.muscleIds, results)}
            </p>

            {isOpen && (
              <ul className="mt-3 space-y-2 border-t border-line pt-3">
                {region.muscleIds.map((id) => {
                  const result = results[id];
                  return (
                    <li key={id} className="rounded-lg border border-line/70 bg-ink/40 p-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: STAGE_DOT_COLORS[result.stage] }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-slate-200">{MUSCLE_BY_ID[id].name}</span>
                        <span className={`text-[11px] ${STAGE_TEXT_COLORS[result.stage]}`}>{STAGE_LABELS[result.stage]}</span>
                        {result.isOverloaded && (
                          <span className="rounded border border-red-500/40 px-1 text-[10px] text-red-300">超负荷积压</span>
                        )}
                        <span className="ml-auto font-mono text-xs text-slate-300">{result.displayFatigue}%</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span>距可训练 {result.hoursToTrainable === 0 ? '已就绪' : `约 ${result.hoursToTrainable}h`}</span>
                        <span>完全恢复 {result.hoursToFullRecovery === 0 ? '已完成' : `约 ${result.hoursToFullRecovery}h`}</span>
                        <button
                          type="button"
                          onClick={() => onRecordMuscle(id)}
                          className="ml-auto flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[11px] text-emerald-300 hover:border-emerald-500/50"
                        >
                          <PenLine size={11} aria-hidden="true" />
                          去记录此部位动作
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}