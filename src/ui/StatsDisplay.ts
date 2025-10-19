import type { Territory } from '../types/game';

export class StatsDisplay {
  private container: HTMLElement;

  constructor(containerId: string) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    this.container = element;
  }

  update(turn: number, territories: Territory[]): void {
    const turnDisplay = `<div class="text-lg font-semibold mb-4">ターン: <span class="text-blue-600">${turn}</span></div>`;

    const territoriesDisplay = territories
      .filter((_, idx) => idx !== 0) // 外壁を除外
      .map(territory => {
        const barWidth = Math.max(0, territory.cellCount * 0.01); // スケーリング
        return `
          <div class="mb-2">
            <div class="flex items-center justify-between mb-1">
              <div class="flex items-center gap-2">
                <span class="w-4 h-4 rounded" style="background-color: ${territory.color}"></span>
                <span class="font-medium">${territory.name}</span>
              </div>
              <span class="text-sm text-gray-600">${territory.cellCount}</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div
                class="h-2 rounded-full transition-all duration-300"
                style="width: ${barWidth}%; background-color: ${territory.color}"
              ></div>
            </div>
          </div>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="bg-white rounded-lg shadow-md p-4">
        ${turnDisplay}
        <div class="space-y-2">
          ${territoriesDisplay}
        </div>
      </div>
    `;
  }
}
