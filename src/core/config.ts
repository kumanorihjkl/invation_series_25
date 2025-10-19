import type { Stage } from '../types/game';
import { stageKanto128x128 } from '../stages/kanto128x128';
import { stageNippon128x128 } from '../stages/nippon128x128';

// ビルトインステージ
const builtinStages: Stage[] = [
  stageKanto128x128,
  stageNippon128x128,
];

// カスタムステージを含む全ステージ
export let stages: Stage[] = [...builtinStages];

export let stage: Stage = stages[0];

export function setStage(index: number): void {
  if (index >= 0 && index < stages.length) {
    stage = stages[index];
  }
}

export function addCustomStage(customStage: Stage): number {
  stages.push(customStage);
  return stages.length - 1;
}

export function reloadStages(customStages: Stage[]): void {
  stages = [...builtinStages, ...customStages];
}

export function getBuiltinStagesCount(): number {
  return builtinStages.length;
}