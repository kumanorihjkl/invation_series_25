import type { Stage } from '../types/game';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export function validateStage(data: any): ValidationResult {
  const errors: string[] = [];

  // 基本的な型チェック
  if (typeof data !== 'object' || data === null) {
    errors.push('データがオブジェクトではありません');
    return { isValid: false, errors };
  }

  // 必須フィールドのチェック
  if (typeof data.width !== 'number' || data.width <= 0) {
    errors.push('width は正の数値である必要があります');
  }

  if (typeof data.height !== 'number' || data.height <= 0) {
    errors.push('height は正の数値である必要があります');
  }

  if (typeof data.groupsNum !== 'number' || data.groupsNum <= 0) {
    errors.push('groupsNum は正の数値である必要があります');
  }

  // colors の検証
  if (!Array.isArray(data.colors)) {
    errors.push('colors は配列である必要があります');
  } else if (data.colors.length !== data.groupsNum) {
    errors.push(`colors の長さは groupsNum (${data.groupsNum}) と一致する必要があります`);
  } else if (!data.colors.every((c: any) => typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c))) {
    errors.push('colors は "#RRGGBB" 形式の色コード配列である必要があります');
  }

  // groupNames の検証
  if (!Array.isArray(data.groupNames)) {
    errors.push('groupNames は配列である必要があります');
  } else if (data.groupNames.length !== data.groupsNum) {
    errors.push(`groupNames の長さは groupsNum (${data.groupsNum}) と一致する必要があります`);
  } else if (!data.groupNames.every((n: any) => typeof n === 'string')) {
    errors.push('groupNames は文字列の配列である必要があります');
  }

  // initialMap の検証
  if (!Array.isArray(data.initialMap)) {
    errors.push('initialMap は配列である必要があります');
  } else {
    const expectedLength = data.width * data.height;
    if (data.initialMap.length !== expectedLength) {
      errors.push(`initialMap の長さは width × height (${expectedLength}) である必要があります`);
    }

    if (!data.initialMap.every((v: any) => typeof v === 'number' && v >= 0 && v < data.groupsNum)) {
      errors.push(`initialMap の値は 0 から ${data.groupsNum - 1} の範囲の数値である必要があります`);
    }
  }

  // stageName はオプション
  if (data.stageName !== undefined && typeof data.stageName !== 'string') {
    errors.push('stageName は文字列である必要があります');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function parseStageFromJSON(jsonString: string): { stage: Stage | null; error: string | null } {
  try {
    const data = JSON.parse(jsonString);
    const validation = validateStage(data);

    if (!validation.isValid) {
      return {
        stage: null,
        error: `バリデーションエラー:\n${validation.errors.join('\n')}`
      };
    }

    return {
      stage: data as Stage,
      error: null
    };
  } catch (e) {
    return {
      stage: null,
      error: `JSONパースエラー: ${e instanceof Error ? e.message : String(e)}`
    };
  }
}
