export interface Stage {
  stageName?: string;
  width: number;
  height: number;
  groupsNum: number;
  colors: string[];
  groupNames: string[];
  initialMap: number[];
}

export interface Territory {
  id: number;
  name: string;
  color: string;
  cellCount: number;
}

export interface GameState {
  turn: number;
  territories: Territory[];
  currentMap: number[];
  previousMap: number[];
  cellStrength: number[];
  isRunning: boolean;
  updateStats: boolean;
  gameSpeed: number;
}
