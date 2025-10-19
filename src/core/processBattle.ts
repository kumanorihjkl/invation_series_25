export const processBattleCore = (previousMap: number[], width: number, height: number) : number[] => {
  // 戦闘処理のロジックをここに実装
  const maxCells = width * height;
  const cellStrength = new Array(maxCells).fill(0).map(() => Math.random());
  const currentMap = [...previousMap];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const baseIndex = y * width + x;
      // 壁セルはスキップ
      if (previousMap[baseIndex] === 0) continue;
      // 前のターンの領土マップと強さを取得
      let strongestTerritory = previousMap[baseIndex];
      let strongestValue = cellStrength[baseIndex];
      // 左
      if (x > 0) {
        const leftIndex = baseIndex - 1;
        if (previousMap[leftIndex] !== 0 && cellStrength[leftIndex] > strongestValue) {
          strongestTerritory = previousMap[leftIndex];
          strongestValue = cellStrength[leftIndex];
        }
      }
      // 右
      if (x < width - 1) {
        const rightIndex = baseIndex + 1;
        if (previousMap[rightIndex] !== 0 && cellStrength[rightIndex] > strongestValue) {
          strongestTerritory = previousMap[rightIndex];
          strongestValue = cellStrength[rightIndex];
        }
      }
      // 上
      if (y > 0) {
        const topIndex = (y - 1) * width + x;
        if (previousMap[topIndex] !== 0 && cellStrength[topIndex] > strongestValue) {
          strongestTerritory = previousMap[topIndex];
          strongestValue = cellStrength[topIndex];
        }
      }
      // 下
      if (y < height - 1) {
        const bottomIndex = (y + 1) * width + x;
        if (previousMap[bottomIndex] !== 0 && cellStrength[bottomIndex] > strongestValue) {
          strongestTerritory = previousMap[bottomIndex];
          strongestValue = cellStrength[bottomIndex];
        }
      }
      // セルを更新
      currentMap[baseIndex] = strongestTerritory;
    }
  }
  return currentMap;
};