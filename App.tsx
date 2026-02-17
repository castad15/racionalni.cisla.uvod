import React, { useState, useEffect, useCallback } from 'react';
import { 
  ChevronRight, Home, CheckCircle2, XCircle, Trophy, 
  ArrowLeftRight, Layers, RefreshCw, Star, AlertCircle, 
  HelpCircle, TrendingUp, BookOpen, Clock, RotateCcw
} from 'lucide-react';

/** 
 * KONSTANTY A TYPY
 */
enum Difficulty {
  EASY = 'LEHKÁ',
  MEDIUM = 'STŘEDNÍ',
  HARD = 'TĚŽKÁ'
}

enum Mode {
  MENU = 'MENU',
  AXIS = 'AXIS',
  COMPARE = 'COMPARE',
  CONVERT = 'CONVERT',
  FRACTIONS = 'FRACTIONS',
  TEST = 'TEST',
  RESULTS = 'RESULTS',
  ERRORS = 'ERRORS'
}

interface RationalNumber {
  value: number;
  display: string;
}

interface AxisTask {
  id: string;
  type: 'axis';
  range: [number, number];
  slots: { value: number; xPercent: number }[];
  options: RationalNumber[];
}

interface CompareTask {
  id: string;
  type: 'compare';
  left: RationalNumber;
  right: RationalNumber;
  correct: '<' | '>' | '=';
}

interface ConvertTask {
  id: string;
  type: 'convert' | 'fractions';
  question: RationalNumber;
  answer: string;
}

type Task = AxisTask | CompareTask | ConvertTask;

interface HistoryRecord {
  id: string;
  date: string;
  label: string;
  difficulty: Difficulty;
  score: number;
  total: number;
  grade?: number;
}

/** 
 * LOGIKA GENERÁTORŮ
 */
const uid = () => Math.random().toString(36).substring(2, 11);

const format = (n: number, forceFrac = false): string => {
  const p = Math.round(n * 1e10) / 1e10;
  const abs = Math.abs(p);
  const sign = p < 0 ? "-" : "";
  
  if (Number.isInteger(p) && !forceFrac) return p.toString();
  
  if (forceFrac) {
    const ds = [2, 3, 4, 5, 8, 10, 20, 25];
    const whole = Math.floor(abs + 1e-10);
    const part = abs - whole;
    if (part < 1e-10) return sign + whole;
    for (const d of ds) {
      const num = Math.round(part * d);
      if (Math.abs(part - (num / d)) < 1e-10) {
        if (whole === 0) return sign + num + "/" + d;
        return sign + whole + " " + num + "/" + d;
      }
    }
  }
  return p.toFixed(4).replace(/0+$/, "").replace(/\.$/, "").replace(".", ",");
};

const genTasks = {
  axis: (d: Difficulty, count: number): AxisTask[] => {
    const list: AxisTask[] = [];
    const range = d === Difficulty.EASY ? 5 : 10;
    const ds = d === Difficulty.EASY ? [2, 10] : [2, 4, 5, 8, 10];
    for (let i = 0; i < count; i++) {
      const slots: any[] = [];
      const used = new Set<string>();
      while (slots.length < 3) {
        const den = ds[Math.floor(Math.random() * ds.length)];
        const val = (Math.floor(Math.random() * (range * 2 * den + 1)) - (range * den)) / den;
        if (!used.has(val.toFixed(8))) {
          used.add(val.toFixed(8));
          slots.push({ value: val, xPercent: ((val + range) / (range * 2)) * 100 });
        }
      }
      slots.sort((a,b) => a.value - b.value);
      const options = slots.map(s => ({ value: s.value, display: format(s.value, Math.random() > 0.5) }));
      while (options.length < 5) {
        const val = (Math.floor(Math.random() * (range * 20 + 1)) - (range * 10)) / 10;
        if (!used.has(val.toFixed(8))) {
          used.add(val.toFixed(8));
          options.push({ value: val, display: format(val, Math.random() > 0.5) });
        }
      }
      list.push({ id: uid(), type: 'axis', range: [-range, range], slots, options: options.sort(() => Math.random() - 0.5) });
    }
    return list;
  },
  compare: (d: Difficulty, count: number): CompareTask[] => {
    const list: CompareTask[] = [];
    const ds = d === Difficulty.EASY ? [2, 10] : [2, 3, 4, 5, 8, 10];
    for (let i = 0; i < count; i++) {
      const v1 = (Math.floor(Math.random() * 21) - 10) / ds[Math.floor(Math.random() * ds.length)];
      const v2 = (Math.floor(Math.random() * 21) - 10) / ds[Math.floor(Math.random() * ds.length)];
      list.push({
        id: uid(), type: 'compare',
        left: { value: v1, display: format(v1, Math.random() > 0.5) },
        right: { value: v2, display: format(v2, Math.random() > 0.5) },
        correct: v1 < v2 ? '<' : v1 > v2 ? '>' : '='
      });
    }
    return list;
  },
  convert: (d: Difficulty, count: number): ConvertTask[] => {
    const list: ConvertTask[] = [];
    const ds = [2, 4, 5, 8, 10, 20, 25];
    for (let i = 0; i < count; i++) {
      const den = ds[Math.floor(Math.random() * (d === Difficulty.EASY ? 3 : ds.length))];
      const val = (Math.floor(Math.random() * (den * 2)) + 1) / den * (Math.random() > 0.5 ? 1 : -1);
      const toDec = Math.random() > 0.5;
      list.push({
        id: uid(), type: 'convert',
        question: { value: val, display: format(val, toDec) },
        answer: format(val, !toDec)
      });
    }
    return list;
  }
};

/** 
 * KOMPONENTY PRO ZOBRAZENÍ
 */
const Fraction = ({ text }: { text: string }) => {
  if (!text || !text.includes('/')) return <span className="font-bold">{text || '?'}</span>;
  const isMixed = text.includes(' ');
  let whole = '';
  let frac = text;
  if (isMixed) {
    const p = text.split(' ');
    whole = p[0];
    frac = p[1];
  }
  const isNeg = frac.startsWith('-');
  const pure = isNeg ? frac.substring(1) : frac;
  const [n, d] = pure.split('/');
  return (
    <span className="inline-flex items-center align-middle whitespace-nowrap">
      {whole && <span className="mr-1 font-bold">{whole}</span>}
      {isNeg && !whole && <span className="mr-0.5 font-bold">−</span>}
      <span className="fraction">
        <span className="fraction-num font-bold text-[0.85em]">{n}</span>
        <span className="font-bold text-[0.85em]">{d}</span>
      </span>
    </span>
  );
};

/** 
 * HLAVNÍ APLIKACE
 */
export default function App() {
  const [mode, setMode] = useState<Mode>(Mode.MENU);
  const [diff, setDiff] = useState<Difficulty>(Difficulty.EASY);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [current, setCurrent] = useState(0);
  const [ans, setAns] = useState<any[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    const h = localStorage.getItem('math_h');
    if (h) setHistory(JSON.parse(h));
  }, []);

  const start = (m: Mode, d: Difficulty) => {
    let t: Task[] = [];
    const count = m === Mode.TEST ? 15 : 10;
    if (m === Mode.AXIS) t = genTasks.axis(d, count);
    else if (m === Mode.COMPARE) t = genTasks.compare(d, count);
    else if (m === Mode.CONVERT || m === Mode.FRACTIONS) t = genTasks.convert(d, count);
    else if (m === Mode.TEST) {
      t = [...genTasks.axis(d, 5), ...genTasks.compare(d, 5), ...genTasks.convert(d, 5)].sort(() => Math.random() - 0.5);
    } else if (m === Mode.ERRORS) {
      const f = JSON.parse(localStorage.getItem('math_f') || '[]');
      if (f.length === 0) return alert("Žádné chyby k opravě.");
      t = f.sort(() => Math.random() - 0.5).slice(0, 10);
    }
    setTasks(t);
    setAns(new Array(t.length).fill(null));
    setMode(m);
    setDiff(d);
    setCurrent(0);
    setEvaluating(false);
    setScore(0);
  };

  const validate = (task: Task, a: any) => {
    if (a === null || a === undefined) return false;
    if (task.type === 'compare') return a === task.correct;
    if (task.type === 'axis') return task.slots.every((s, i) => a[i] !== null && Math.abs(a[i] - s.value) < 1e-9);
    const u = String(a).replace(/\s+/g, '').replace(',', '.').toLowerCase();
    const c = String(task.answer).replace(/\s+/g, '').replace(',', '.').toLowerCase();
    return u === c;
  };

  const onCheck = () => {
    const ok = validate(tasks[current], ans[current]);
    if (ok) {
      setScore(s => s + 1);
      const f = JSON.parse(localStorage.getItem('math_f') || '[]');
      localStorage.setItem('math_f', JSON.stringify(f.filter((x: any) => x.id !== tasks[current].id)));
    } else {
      const f = JSON.parse(localStorage.getItem('math_f') || '[]');
      if (!f.find((x: any) => x.id === tasks[current].id)) {
        f.push(tasks[current]);
        localStorage.setItem('math_f', JSON.stringify(f.slice(-30)));
      }
    }
    setEvaluating(true);
  };

  const onNext = () => {
    if (current < tasks.length - 1) {
      setCurrent(current + 1);
      setEvaluating(false);
    } else {
      const finalScore = score + (validate(tasks[current], ans[current]) ? 1 : 0);
      const grade = mode === Mode.TEST ? (finalScore / tasks.length >= 0.9 ? 1 : finalScore / tasks.length >= 0.75 ? 2 : finalScore / tasks.length >= 0.5 ? 3 : finalScore / tasks.length >= 0.3 ? 4 : 5) : undefined;
      const rec: HistoryRecord = {
        id: uid(), date: new Date().toISOString(),
        label: mode === Mode.TEST ? 'Test' : 'Trénink',
        difficulty: diff, score: finalScore, total: tasks.length, grade
      };
      const newH = [rec, ...history].slice(0, 50);
      setHistory(newH);
      localStorage.setItem('math_h', JSON.stringify(newH));
      setMode(Mode.MENU);
    }
  };

  if (mode === Mode.MENU) return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto flex flex-col justify-center">
      <header className="text-center mb-12 animate-fade-in">
        <div className="bg-white p-6 rounded-[2rem] card-shadow inline-block mb-6 text-blue-600">
          <BookOpen size={64} />
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 mb-4 tracking-tight">Racionální Čísla</h1>
        <p className="text-slate-500 font-medium text-lg">Hravé procvičování zlomků a desetinných čísel</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { id: Mode.AXIS, title: 'Číselná Osa', icon: <TrendingUp className="text-blue-500" /> },
          { id: Mode.COMPARE, title: 'Porovnávání', icon: <RefreshCw className="text-emerald-500" /> },
          { id: Mode.CONVERT, title: 'Převody', icon: <ArrowLeftRight className="text-amber-500" /> },
          { id: Mode.FRACTIONS, title: 'Zlomky', icon: <Layers className="text-indigo-500" /> }
        ].map(item => (
          <div key={item.id} className="bg-white p-8 rounded-[2.5rem] card-shadow border border-slate-50 flex flex-col group transition-all hover:scale-[1.02]">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-4 bg-slate-50 rounded-2xl group-hover:bg-white transition-colors">{item.icon}</div>
              <h3 className="font-bold text-slate-800 uppercase tracking-widest text-sm">{item.title}</h3>
            </div>
            <div className="space-y-2 mt-auto">
              {Object.values(Difficulty).map(d => (
                <button key={d} onClick={() => start(item.id, d)} className="w-full py-4 px-5 rounded-2xl border-2 border-slate-50 hover:bg-slate-900 hover:text-white text-left font-bold text-slate-500 transition-all flex justify-between items-center text-xs">
                  {d} <ChevronRight size={14} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full">
        <button onClick={() => start(Mode.TEST, Difficulty.MEDIUM)} className="bg-slate-900 p-8 rounded-[2.5rem] text-white flex flex-col items-center justify-center gap-4 shadow-xl hover:-translate-y-1 transition-all">
          <Trophy className="text-amber-400" size={48} />
          <span className="font-extrabold text-2xl">Velký Test</span>
        </button>
        <button onClick={() => setMode(Mode.RESULTS)} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex flex-col items-center justify-center gap-4 card-shadow hover:-translate-y-1 transition-all">
          <Clock className="text-indigo-500" size={48} />
          <span className="font-extrabold text-2xl text-slate-800">Historie</span>
        </button>
        <button onClick={() => start(Mode.ERRORS, Difficulty.MEDIUM)} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 flex flex-col items-center justify-center gap-4 card-shadow hover:-translate-y-1 transition-all">
          <AlertCircle className="text-red-500" size={48} />
          <span className="font-extrabold text-2xl text-slate-800">Oprava Chyb</span>
        </button>
      </div>
    </div>
  );

  if (mode === Mode.RESULTS) return (
    <div className="min-h-screen p-6 md:p-12 max-w-5xl mx-auto">
      <button onClick={() => setMode(Mode.MENU)} className="mb-8 flex items-center font-bold text-slate-400 hover:text-slate-900 transition-colors">
        <Home className="mr-3" size={24} /> Domů
      </button>
      <div className="bg-white p-10 md:p-16 rounded-[4rem] card-shadow border border-slate-50">
        <h2 className="text-4xl font-black text-slate-900 mb-12 flex items-center gap-4">
          <Star className="text-amber-500" size={40} /> Tvé Výsledky
        </h2>
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="py-20 text-center text-slate-300 font-bold text-xl italic">Zatím žádné záznamy.</div>
          ) : history.map(r => (
            <div key={r.id} className="flex flex-col md:flex-row items-center justify-between p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
              <div className="flex flex-col gap-1 mb-4 md:mb-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{new Date(r.date).toLocaleDateString('cs-CZ')}</span>
                <span className="text-xl font-black text-slate-800">{r.label} <span className="text-[10px] bg-white px-3 py-1 rounded-full text-slate-400 ml-2">{r.difficulty}</span></span>
              </div>
              <div className="flex items-center gap-10">
                <div className="text-center">
                  <div className="text-[10px] font-bold text-slate-300 uppercase">Body</div>
                  <div className="text-2xl font-black text-emerald-600">{r.score} <span className="text-slate-200 text-sm">/ {r.total}</span></div>
                </div>
                {r.grade && (
                  <div className="w-12 h-12 flex items-center justify-center rounded-2xl font-black text-white text-xl shadow-lg bg-emerald-500">{r.grade}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const curTask = tasks[current];
  const curAns = ans[current];
  const okNow = evaluating && validate(curTask, curAns);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white/90 backdrop-blur-md border-b px-8 py-6 flex items-center justify-between sticky top-0 z-50">
        <button onClick={() => setMode(Mode.MENU)} className="p-3 hover:bg-slate-50 rounded-xl transition-all text-slate-400 hover:text-slate-900"><Home size={24} /></button>
        <div className="text-center">
          <span className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Úkol {current + 1} / {tasks.length}</span>
          <span className="inline-block text-xs font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-full">{diff}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-right">
            <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Skóre</div>
            <div className="text-xl font-black text-emerald-600 leading-none">{score}</div>
          </div>
          <HelpCircle className="text-slate-200 cursor-help" size={24} />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 animate-fade-in">
        <div className="w-full max-w-5xl bg-white rounded-[3.5rem] p-10 md:p-20 card-shadow border border-slate-50 mb-10 min-h-[500px] flex items-center justify-center relative">
          <div className="w-full">
            {curTask?.type === 'axis' ? (
              <div className="w-full py-10 relative">
                <div className="relative h-40 flex items-center mb-12 px-2">
                  <div className="absolute left-0 right-0 h-1 bg-slate-200 rounded-full" />
                  {Array.from({ length: curTask.range[1] - curTask.range[0] + 1 }, (_, i) => curTask.range[0] + i).map(v => (
                    <div key={v} className="absolute flex flex-col items-center" style={{ left: `${5 + ((v - curTask.range[0]) / (curTask.range[1] - curTask.range[0])) * 90}%` }}>
                      <div className={`w-0.5 ${v === 0 ? 'h-10 bg-slate-800' : 'h-4 bg-slate-300'}`} />
                      <div className="mt-2 text-[10px] font-black text-slate-400">{v}</div>
                    </div>
                  ))}
                  {curTask.slots.map((s, i) => {
                    const val = (ans[current] || [])[i];
                    const opt = curTask.options.find(o => o.value === val);
                    const isTop = i % 2 === 0;
                    const isOk = evaluating ? Math.abs(val - s.value) < 1e-9 : null;
                    return (
                      <div key={i} className="absolute flex flex-col items-center" style={{ left: `${s.xPercent}%` }}>
                        <div className="w-4 h-4 rounded-full bg-blue-600 border-4 border-white shadow-lg z-10" />
                        <div className={`w-0.5 bg-blue-50 absolute ${isTop ? 'bottom-1/2 h-20' : 'top-1/2 h-20'}`} />
                        <div
                          onDragOver={e => e.preventDefault()}
                          onDrop={e => {
                            if (evaluating) return;
                            const v = parseFloat(e.dataTransfer.getData('v'));
                            const n = [...(ans[current] || new Array(3).fill(null))];
                            n[i] = v;
                            const newA = [...ans]; newA[current] = n; setAns(newA);
                          }}
                          onClick={() => { if (!evaluating) { const n = [...(ans[current] || [])]; n[i] = null; const newA = [...ans]; newA[current] = n; setAns(newA); }}}
                          className={`absolute w-20 h-14 border-2 rounded-2xl flex items-center justify-center transition-all cursor-pointer shadow-sm
                            ${isTop ? '-top-28' : '-bottom-28'}
                            ${val === null || val === undefined ? 'bg-slate-50 border-dashed border-slate-200' : 'bg-white border-solid border-blue-400'}
                            ${isOk === true ? 'border-emerald-500 bg-emerald-50' : isOk === false ? 'border-red-500 bg-red-50' : ''}
                          `}
                        >
                          <Fraction text={opt ? opt.display : ''} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {!evaluating && (
                  <div className="flex flex-wrap justify-center gap-3 mt-24 p-8 bg-slate-50/50 rounded-3xl border border-slate-100 shadow-inner">
                    {curTask.options.map((o, idx) => {
                      const used = (ans[current] || []).includes(o.value);
                      return (
                        <div key={idx} draggable={!used} onDragStart={e => e.dataTransfer.setData('v', o.value.toString())}
                          className={`px-5 py-3 bg-white border-2 rounded-xl font-black shadow-md transition-all text-lg
                            ${used ? 'opacity-20 cursor-not-allowed scale-90' : 'cursor-grab hover:border-blue-500 hover:shadow-xl border-slate-50'}
                          `}
                        >
                          <Fraction text={o.display} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : curTask?.type === 'compare' ? (
              <div className="flex items-center justify-center gap-10 md:gap-16 py-10 w-full">
                <div className="w-40 h-40 md:w-56 md:h-56 bg-white border-2 border-slate-100 rounded-[3rem] flex items-center justify-center text-4xl font-black card-shadow">
                  <Fraction text={curTask.left.display} />
                </div>
                <div className={`w-24 h-24 md:w-32 md:h-32 border-4 rounded-[2.5rem] flex items-center justify-center text-5xl font-black transition-all
                  ${okNow ? 'border-emerald-500 bg-emerald-50 text-emerald-600' : evaluating ? 'border-red-500 bg-red-50 text-red-600' : 'border-slate-100 bg-white text-slate-200'}
                `}>
                  {typeof curAns === 'string' ? curAns : '?'}
                </div>
                <div className="w-40 h-40 md:w-56 md:h-56 bg-white border-2 border-slate-100 rounded-[3rem] flex items-center justify-center text-4xl font-black card-shadow">
                  <Fraction text={curTask.right.display} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-12 py-10 w-full">
                <div className="flex flex-wrap justify-center items-center gap-10">
                  <div className="w-48 h-48 md:w-64 md:h-64 bg-white border-2 border-slate-100 rounded-[4rem] flex items-center justify-center text-5xl font-black card-shadow text-center p-6">
                    <Fraction text={curTask.question.display} />
                  </div>
                  <ArrowLeftRight className="text-slate-100 hidden sm:block" size={64} />
                  <div className="relative">
                    <input
                      type="text"
                      disabled={evaluating}
                      value={typeof curAns === 'string' ? curAns : ''}
                      onChange={e => { const a = [...ans]; a[current] = e.target.value; setAns(a); }}
                      placeholder="..."
                      className={`w-48 h-28 md:w-72 md:h-44 text-center text-5xl font-black rounded-[3rem] border-4 outline-none transition-all
                        ${okNow ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : evaluating ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-100 focus:border-blue-400 bg-white shadow-inner'}
                      `}
                    />
                    {evaluating && !okNow && (
                      <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 text-emerald-600 font-black whitespace-nowrap bg-emerald-50 px-6 py-2 rounded-full text-xl border border-emerald-100 shadow-xl z-30">
                        Správně: <Fraction text={curTask.answer} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="w-full max-w-5xl flex justify-center min-h-[140px]">
          {!evaluating ? (
            <div className="flex gap-4">
              {curTask?.type === 'compare' && ['<', '=', '>'].map(op => (
                <button key={op} onClick={() => { const a = [...ans]; a[current] = op; setAns(a); }}
                  className={`w-28 h-28 bg-white border-4 rounded-[2rem] text-5xl font-black shadow-xl transition-all hover:scale-110 active:scale-95
                    ${curAns === op ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-blue-200' : 'border-slate-50 text-slate-800'}
                  `}
                >
                  {op}
                </button>
              ))}
            </div>
          ) : (
            <div className={`px-16 py-8 rounded-[3rem] border-4 flex items-center gap-6 text-4xl font-black shadow-2xl animate-fade-in
              ${okNow ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'}
            `}>
              {okNow ? <CheckCircle2 size={56} className="text-emerald-500" /> : <XCircle size={56} className="text-red-500" />}
              <span>{okNow ? 'Skvěle!' : 'Nevadí!'}</span>
            </div>
          )}
        </div>
      </main>

      <footer className="p-10 border-t bg-white flex justify-center sticky bottom-0 z-40">
        {!evaluating ? (
          <button onClick={onCheck} disabled={curAns === null || curAns === "" || (Array.isArray(curAns) && curAns.some(v => v === null))}
            className="w-full sm:w-auto px-32 py-8 bg-slate-900 text-white rounded-[2.5rem] font-black text-3xl shadow-2xl hover:bg-slate-800 active:scale-95 transition-all disabled:opacity-5 disabled:grayscale disabled:cursor-not-allowed"
          >
            Zkontrolovat
          </button>
        ) : (
          <button onClick={onNext} className="w-full sm:w-auto px-32 py-8 bg-blue-600 text-white rounded-[2.5rem] font-black text-3xl shadow-2xl hover:bg-blue-500 active:scale-95 transition-all shadow-blue-200"
          >
            {current === tasks.length - 1 ? 'Dokončit' : 'Další úkol'}
          </button>
        )}
      </footer>
    </div>
  );
}