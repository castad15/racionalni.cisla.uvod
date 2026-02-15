
import { RationalNumber, AxisTask, CompareTask, ConvertTask, Difficulty, TestResult } from './types';

/**
 * Převede číslo na textovou reprezentaci (zlomek, desetinné, nebo celé).
 */
export const formatRational = (num: number, forceFraction: boolean = false): string => {
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  const eps = 0.0001;

  if (Number.isInteger(num) && !forceFraction) return num.toString();

  if (forceFraction) {
    const commonFractions = [
      { d: 2, n: [1] },
      { d: 3, n: [1, 2] },
      { d: 4, n: [1, 3] },
      { d: 5, n: [1, 2, 3, 4] },
      { d: 8, n: [1, 3, 5, 7] },
      { d: 10, n: [1, 3, 7, 9] },
      { d: 20, n: [1, 3, 7, 9, 11, 13, 17, 19] },
      { d: 25, n: [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14] },
      { d: 50, n: [1, 3, 7, 9, 11, 13, 17, 19, 21, 23] }
    ];

    const integerPart = Math.floor(abs);
    const fractionalPart = abs - integerPart;

    for (const group of commonFractions) {
      for (const numerator of group.n) {
        if (Math.abs(fractionalPart - (numerator / group.d)) < eps) {
          const totalNumerator = integerPart * group.d + numerator;
          return `${sign}${totalNumerator}/${group.d}`;
        }
      }
    }
  }
  
  const str = num.toFixed(3).replace(/\.?0+$/, '');
  return str.replace('.', ',');
};

/**
 * Převede číslo na smíšené číslo ve formátu "I N/D".
 */
export const formatMixed = (num: number): string => {
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  const integerPart = Math.floor(abs);
  const fractionalPart = abs - integerPart;
  const eps = 0.0001;

  if (fractionalPart < eps) return sign + integerPart.toString();

  const denoms = [2, 3, 4, 5, 8, 10, 20, 25, 50];
  for (const d of denoms) {
    const n = Math.round(fractionalPart * d);
    if (Math.abs(fractionalPart - (n / d)) < eps) {
      return `${sign}${integerPart > 0 ? integerPart + " " : ""}${n}/${d}`.trim();
    }
  }
  return formatRational(num, true);
};

export const generateAxisTasks = (difficulty: Difficulty, count: number = 50): AxisTask[] => {
  const tasks: AxisTask[] = [];
  const rangeMap = { [Difficulty.EASY]: 5, [Difficulty.MEDIUM]: 10, [Difficulty.HARD]: 15 };
  const range = rangeMap[difficulty];
  const MIN_DISTANCE = 0.6; 

  for (let i = 0; i < count; i++) {
    const min = -range;
    const max = range;
    const slots: { value: number; xPercent: number }[] = [];
    const usedValues = new Set<number>();

    while (slots.length < 4) {
      let val: number;
      if (difficulty === Difficulty.EASY) {
        val = (Math.random() > 0.5) 
          ? Math.floor(Math.random() * (max - min + 1)) + min
          : (Math.floor(Math.random() * (max - min) * 2) + min * 2) / 2;
      } else if (difficulty === Difficulty.MEDIUM) {
        val = (Math.floor(Math.random() * (max - min) * 4) + min * 4) / 4;
      } else {
        val = (Math.floor(Math.random() * (max - min) * 5) + min * 5) / 5;
      }

      const isTooClose = slots.some(s => Math.abs(s.value - val) < MIN_DISTANCE);

      if (!usedValues.has(val) && !isTooClose) {
        usedValues.add(val);
        const xPercent = ((val - min) / (max - min)) * 100;
        slots.push({ value: val, xPercent });
      }
    }

    slots.sort((a, b) => a.xPercent - b.xPercent);

    const options: RationalNumber[] = slots.map(s => {
      const fractionProb = difficulty === Difficulty.MEDIUM ? 0.5 : 0.6;
      const isFrac = !Number.isInteger(s.value) && Math.random() < fractionProb;
      return {
        value: s.value,
        display: formatRational(s.value, isFrac)
      };
    });

    let trapVal: number;
    let attempts = 0;
    do {
      const base = slots[Math.floor(Math.random() * slots.length)].value;
      const step = difficulty === Difficulty.HARD ? 0.2 : 0.25;
      const offset = (Math.random() > 0.5 ? step : -step);
      trapVal = base + offset;
      attempts++;
    } while ((usedValues.has(trapVal) || trapVal < min || trapVal > max) && attempts < 10);
    
    if (usedValues.has(trapVal)) trapVal = max + 1;

    options.push({ 
      value: trapVal, 
      display: formatRational(trapVal, !Number.isInteger(trapVal) && Math.random() < 0.5) 
    });
    options.sort(() => Math.random() - 0.5);

    tasks.push({ id: i, range: [min, max], slots, options });
  }
  return tasks;
};

export const generateCompareTasks = (difficulty: Difficulty, count: number = 50): CompareTask[] => {
  const tasks: CompareTask[] = [];
  const rangeMap = { [Difficulty.EASY]: 10, [Difficulty.MEDIUM]: 20, [Difficulty.HARD]: 30 };
  const range = rangeMap[difficulty];

  for (let i = 0; i < count; i++) {
    const getVal = () => {
      let val: number;
      if (difficulty === Difficulty.EASY) {
        val = (Math.random() > 0.5) 
          ? Math.floor(Math.random() * range)
          : Math.floor(Math.random() * range * 2) / 2;
      } else if (difficulty === Difficulty.MEDIUM) {
        val = (Math.floor(Math.random() * range * 4)) / 4;
      } else {
        val = (Math.floor(Math.random() * range * 5)) / 5;
      }
      return Math.random() > 0.5 ? -val : val;
    };

    let v1 = getVal();
    let v2 = (Math.random() < 0.25) ? v1 : getVal();

    const op = v1 < v2 ? '<' : v1 > v2 ? '>' : '=';
    
    const fractionProb = difficulty === Difficulty.MEDIUM ? 0.5 : 0.6;
    const forceFrac1 = !Number.isInteger(v1) && Math.random() < fractionProb;
    const forceFrac2 = !Number.isInteger(v2) && Math.random() < fractionProb;

    tasks.push({
      id: i,
      left: { value: v1, display: formatRational(v1, forceFrac1) },
      right: { value: v2, display: formatRational(v2, forceFrac2) },
      correctOperator: op
    });
  }
  return tasks;
};

export const generateConvertTasks = (difficulty: Difficulty, count: number = 20): ConvertTask[] => {
  const pool = [
    { v: 0.5, f: "1/2", d: "0,5" }, { v: 0.25, f: "1/4", d: "0,25" }, { v: 0.75, f: "3/4", d: "0,75" },
    { v: 0.2, f: "1/5", d: "0,2" }, { v: 0.4, f: "2/5", d: "0,4" }, { v: 0.6, f: "3/5", d: "0,6" },
    { v: 0.8, f: "4/5", d: "0,8" }, { v: 0.1, f: "1/10", d: "0,1" }, { v: 0.125, f: "1/8", d: "0,125" },
    { v: 0.375, f: "3/8", d: "0,375" }, { v: 0.04, f: "1/25", d: "0,04" }, { v: 0.12, f: "3/25", d: "0,12" },
    { v: 0.28, f: "7/25", d: "0,28" }, { v: 0.52, f: "13/25", d: "0,52" }, { v: 0.05, f: "1/20", d: "0,05" },
    { v: 0.15, f: "3/20", d: "0,15" }, { v: 0.45, f: "9/20", d: "0,45" }, { v: 0.02, f: "1/50", d: "0,02" },
    { v: 0.22, f: "11/50", d: "0,22" }, { v: 0.025, f: "1/40", d: "0,025" }
  ];

  const combinations: { baseIdx: number; isNegative: boolean; type: 'decToFrac' | 'fracToDec' }[] = [];
  for (let i = 0; i < pool.length; i++) {
    combinations.push({ baseIdx: i, isNegative: false, type: 'decToFrac' });
    combinations.push({ baseIdx: i, isNegative: true, type: 'decToFrac' });
    combinations.push({ baseIdx: i, isNegative: false, type: 'fracToDec' });
    combinations.push({ baseIdx: i, isNegative: true, type: 'fracToDec' });
  }

  const shuffled = combinations.sort(() => Math.random() - 0.5);
  const finalTasks: ConvertTask[] = [];
  const limit = Math.min(count, shuffled.length);

  for (let i = 0; i < limit; i++) {
    const combo = shuffled[i];
    const base = pool[combo.baseIdx];
    const val = combo.isNegative ? -base.v : base.v;
    const displayDec = (combo.isNegative ? "-" : "") + base.d;
    const displayFrac = (combo.isNegative ? "-" : "") + base.f;

    const task: ConvertTask = {
      id: i,
      type: combo.type,
      question: { value: val, display: combo.type === 'decToFrac' ? displayDec : displayFrac },
      correctAnswer: combo.type === 'decToFrac' ? displayFrac : displayDec
    };

    if (difficulty === Difficulty.EASY) {
      let trap: string;
      if (combo.type === 'decToFrac') {
        trap = Math.random() > 0.5 ? (combo.isNegative ? "" : "-") + base.f : (combo.isNegative ? "-" : "") + `1/${[2,3,4,5,10].filter(d => d !== parseInt(base.f.split('/')[1]))[0]}`;
      } else {
        trap = Math.random() > 0.5 ? (combo.isNegative ? "" : "-") + base.d : formatRational(val + 0.1).replace('.', ',');
      }
      task.options = [task.correctAnswer, trap].sort(() => Math.random() - 0.5);
    }
    finalTasks.push(task);
  }
  return finalTasks;
};

export const generateMixedTasks = (difficulty: Difficulty, count: number = 20): ConvertTask[] => {
  const fractionalParts = [
    { v: 0.5, f: "1/2" }, { v: 0.3333, f: "1/3" }, { v: 0.6666, f: "2/3" },
    { v: 0.25, f: "1/4" }, { v: 0.75, f: "3/4" }, { v: 0.2, f: "1/5" },
    { v: 0.4, f: "2/5" }, { v: 0.6, f: "3/5" }, { v: 0.8, f: "4/5" },
    { v: 0.04, f: "1/25" }, { v: 0.08, f: "2/25" }, { v: 0.12, f: "3/25" }
  ];

  const combinations: { intPart: number; fracIdx: number; isNegative: boolean; type: 'mixedToFrac' | 'fracToMixed' }[] = [];
  for (let i = 1; i <= 5; i++) {
    for (let j = 0; j < fractionalParts.length; j++) {
      combinations.push({ intPart: i, fracIdx: j, isNegative: false, type: 'mixedToFrac' });
      combinations.push({ intPart: i, fracIdx: j, isNegative: true, type: 'mixedToFrac' });
      combinations.push({ intPart: i, fracIdx: j, isNegative: false, type: 'fracToMixed' });
      combinations.push({ intPart: i, fracIdx: j, isNegative: true, type: 'fracToMixed' });
    }
  }

  const shuffled = combinations.sort(() => Math.random() - 0.5);
  const finalTasks: ConvertTask[] = [];
  const limit = Math.min(count, shuffled.length);

  for (let i = 0; i < limit; i++) {
    const combo = shuffled[i];
    const base = fractionalParts[combo.fracIdx];
    const [num, den] = base.f.split('/').map(Number);
    
    const val = (combo.intPart + base.v) * (combo.isNegative ? -1 : 1);
    const improperFrac = `${combo.isNegative ? "-" : ""}${combo.intPart * den + num}/${den}`;
    const mixedStr = `${combo.isNegative ? "-" : ""}${combo.intPart} ${base.f}`;

    const task: ConvertTask = {
      id: i,
      type: combo.type,
      question: { value: val, display: combo.type === 'mixedToFrac' ? mixedStr : improperFrac },
      correctAnswer: combo.type === 'mixedToFrac' ? improperFrac : mixedStr
    };

    if (difficulty === Difficulty.EASY) {
      let trap: string;
      if (combo.type === 'mixedToFrac') {
        trap = `${combo.isNegative ? "-" : ""}${combo.intPart * den + (num + 1)}/${den}`;
      } else {
        trap = `${combo.isNegative ? "-" : ""}${combo.intPart} ${[1,2,3,4].filter(n => n !== num)[0]}/${den}`;
      }
      task.options = [task.correctAnswer, trap].sort(() => Math.random() - 0.5);
    }
    finalTasks.push(task);
  }
  return finalTasks;
};

export const getGrade = (errors: number): number => {
  if (errors <= 2) return 1;
  if (errors <= 5) return 2;
  if (errors <= 8) return 3;
  if (errors <= 11) return 4;
  return 5;
};

export const saveResult = async (result: Omit<TestResult, 'id' | 'date'>): Promise<void> => {
  try {
    const response = await fetch('https://httpbin.org/post', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result)
    });
    if (!response.ok) throw new Error('Chyba synchronizace');
    const historyRaw = localStorage.getItem('test_history');
    let history: TestResult[] = historyRaw ? JSON.parse(historyRaw) : [];
    const newEntry: TestResult = { ...result, id: Math.random().toString(36).substr(2, 9), date: new Date().toLocaleString('cs-CZ') };
    history.unshift(newEntry);
    if (history.length > 500) history = history.slice(0, 500);
    localStorage.setItem('test_history', JSON.stringify(history));
  } catch (e) {
    const historyRaw = localStorage.getItem('test_history');
    let history: TestResult[] = historyRaw ? JSON.parse(historyRaw) : [];
    const newEntry: TestResult = { ...result, id: 'offline-' + Date.now(), date: new Date().toLocaleString('cs-CZ') };
    history.unshift(newEntry);
    localStorage.setItem('test_history', JSON.stringify(history));
  }
};
