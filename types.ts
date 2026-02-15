
export enum Difficulty {
  EASY = 'LEHKÁ',
  MEDIUM = 'STŘEDNÍ',
  HARD = 'TĚŽKÁ'
}

export enum Mode {
  MENU = 'MENU',
  PRACTICE_AXIS = 'PRACTICE_AXIS',
  PRACTICE_COMPARE = 'PRACTICE_COMPARE',
  PRACTICE_CONVERT = 'PRACTICE_CONVERT',
  PRACTICE_MIXED = 'PRACTICE_MIXED',
  TEST = 'TEST',
  ADMIN = 'ADMIN'
}

export interface RationalNumber {
  value: number;
  display: string;
}

export interface AxisTask {
  id: number;
  range: [number, number];
  slots: { value: number; xPercent: number }[];
  options: RationalNumber[];
}

export interface CompareTask {
  id: number;
  left: RationalNumber;
  right: RationalNumber;
  correctOperator: '<' | '>' | '=';
}

export interface ConvertTask {
  id: number;
  question: RationalNumber;
  correctAnswer: string;
  options?: string[]; // Jen pro EASY obtížnost
  type: 'decToFrac' | 'fracToDec' | 'mixedToFrac' | 'fracToMixed';
}

export interface TestResult {
  id: string;
  studentName: string;
  date: string;
  mode: string;
  correct: number;
  total: number;
  errors: number;
  grade: number;
}
