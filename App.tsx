
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Mode, Difficulty, AxisTask, CompareTask, ConvertTask, TestResult } from './types';
import { 
  generateAxisTasks, 
  generateCompareTasks, 
  generateConvertTasks,
  generateMixedTasks,
  getGrade, 
  saveResult
} from './utils';
import { 
  ChevronRight, 
  Home, 
  RotateCcw, 
  Settings, 
  CheckCircle2, 
  XCircle, 
  Trophy, 
  Trash2, 
  FileDown, 
  User, 
  Cloud, 
  ArrowLeftRight, 
  Layers 
} from 'lucide-react';

// --- Reusable Components ---

const RationalDisplay: React.FC<{ display: string }> = ({ display }) => {
  const parts = display.split(' ');
  const hasInteger = parts.length > 1;
  const fractionPart = hasInteger ? parts[1] : parts[0];
  const integerPart = hasInteger ? parts[0] : null;

  if (!fractionPart.includes('/')) return <span>{display}</span>;

  const isNegative = fractionPart.startsWith('-');
  const absFraction = isNegative ? fractionPart.substring(1) : fractionPart;
  const [num, den] = absFraction.split('/');

  return (
    <span className="inline-flex items-center align-middle">
      {integerPart && <span className="mr-1.5 font-black text-[1.1em]">{integerPart}</span>}
      {isNegative && !integerPart && <span className="mr-0.5 font-bold">−</span>}
      <span className="flex flex-col items-center leading-none">
        <span className="text-[0.85em] pb-0.5 border-b border-slate-400 min-w-[0.8em] text-center font-bold">{num}</span>
        <span className="text-[0.85em] pt-0.5 min-w-[0.8em] text-center font-bold">{den}</span>
      </span>
    </span>
  );
};

const AdminLogin: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'admin' && password === 'gabra') onLogin();
    else setError(true);
  };

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
      <h2 className="text-2xl font-black mb-6 text-center flex items-center justify-center gap-3">
        <Settings size={32} className="text-slate-600" /> Přihlášení
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Uživatelské jméno</label>
          <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-blue-400 focus:bg-white transition text-base" placeholder="admin" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Heslo</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-blue-400 focus:bg-white transition text-base" />
        </div>
        {error && <p className="text-red-500 text-sm text-center font-bold">Chybné údaje!</p>}
        <button type="submit" className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-black text-lg hover:bg-slate-800 transition shadow-lg">Vstoupit</button>
      </form>
    </div>
  );
};

const NumberLine: React.FC<{
  task: AxisTask;
  userAnswers: (number | null)[];
  onDrop: (index: number, value: number) => void;
  onRemove: (index: number) => void;
  showCorrections?: boolean;
}> = ({ task, userAnswers, onDrop, onRemove, showCorrections }) => {
  const [min, max] = task.range;
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  const ticks = useMemo(() => {
    const arr = [];
    for (let i = min; i <= max; i++) arr.push(i);
    return arr;
  }, [min, max]);

  // Safe access to userAnswers array
  const safeAnswers = userAnswers || [null, null, null, null];

  return (
    <div className="relative h-48 w-full flex items-center select-none mt-2">
      <div className="absolute top-1/2 left-0 w-full h-1.5 bg-slate-300 -translate-y-1/2 rounded-full" />
      {ticks.map((val) => {
        const x = ((val - min) / (max - min)) * 100;
        const isImportant = val === 0 || val === min || val === max;
        return (
          <div key={val} style={{ left: `${x}%` }} className="absolute top-1/2 -translate-x-1/2 flex flex-col items-center">
             <div className={`w-0.5 ${isImportant ? 'h-5 bg-slate-700' : 'h-2 bg-slate-400'} -translate-y-1/2`} />
             <span className={`mt-3 text-[10px] font-black ${isImportant ? 'text-slate-900 scale-110' : 'text-slate-400'}`}>{val}</span>
          </div>
        );
      })}
      {task.slots.map((slot, idx) => {
        const isAbove = idx % 2 === 0;
        const yPosClass = isAbove ? 'top-0' : 'bottom-0';
        const isCorrect = showCorrections ? safeAnswers[idx] === slot.value : null;
        const hasValue = safeAnswers[idx] !== null;

        return (
          <div key={idx} className="absolute h-full flex flex-col justify-center pointer-events-none" style={{ left: `${slot.xPercent}%` }}>
            <div style={{ height: '70px', [isAbove ? 'top' : 'bottom']: '24px' }} className="absolute left-1/2 -translate-x-1/2 w-px bg-slate-300 z-0" />
            <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-blue-500 border-2 border-white shadow-sm z-10" />
            <div 
              className={`absolute pointer-events-auto ${yPosClass} -translate-x-1/2 w-16 h-12 border-2 rounded-xl bg-white flex items-center justify-center text-sm font-bold transition-all z-20 shadow-md
                ${isCorrect === true ? 'border-green-500 bg-green-50 text-green-700' : isCorrect === false ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-300'}
                ${!showCorrections && !hasValue ? 'border-dashed border-slate-200 hover:border-blue-400 cursor-pointer bg-slate-50/50' : 'cursor-pointer hover:bg-slate-50'}
              `}
              onClick={() => { if (!showCorrections && hasValue) onRemove(idx); }}
              onDragOver={handleDragOver}
              onDrop={(e) => { if (showCorrections) return; const val = parseFloat(e.dataTransfer.getData('text/plain')); onDrop(idx, val); }}
            >
              {hasValue && <RationalDisplay display={task.options.find(o => o.value === safeAnswers[idx])?.display || ''} />}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Comparison: React.FC<{
  task: CompareTask;
  userOp: string | null;
  onDrop: (op: string) => void;
  onRemove: () => void;
  showCorrections?: boolean;
}> = ({ task, userOp, onDrop, onRemove, showCorrections }) => {
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  const isCorrect = showCorrections ? userOp === task.correctOperator : null;

  return (
    <div className="flex items-center justify-center space-x-6 h-40">
      <div className="w-28 h-32 bg-white border-2 border-slate-100 rounded-3xl shadow-md flex items-center justify-center text-3xl font-black p-3 text-center"><RationalDisplay display={task.left.display} /></div>
      <div 
        className={`w-16 h-16 border-2 rounded-2xl flex items-center justify-center text-4xl font-black transition-all ${isCorrect === true ? 'border-green-500 bg-green-50 text-green-700' : isCorrect === false ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-300 bg-white'}`}
        onClick={() => { if (!showCorrections && userOp) onRemove(); }}
        onDragOver={handleDragOver}
        onDrop={(e) => { if (showCorrections) return; onDrop(e.dataTransfer.getData('text/plain')); }}
      >{userOp}</div>
      <div className="w-28 h-32 bg-white border-2 border-slate-100 rounded-3xl shadow-md flex items-center justify-center text-3xl font-black p-3 text-center"><RationalDisplay display={task.right.display} /></div>
    </div>
  );
};

const Conversion: React.FC<{
  task: ConvertTask;
  userAnswer: string;
  onAnswerChange: (val: string) => void;
  difficulty: Difficulty;
  showCorrections?: boolean;
}> = ({ task, userAnswer, onAnswerChange, difficulty, showCorrections }) => {
  const normInput = userAnswer.replace(/\s+/g, ' ').trim().replace('.', ',');
  const normCorrect = task.correctAnswer.replace(/\s+/g, ' ').trim().replace('.', ',');
  const isCorrect = showCorrections ? normInput === normCorrect : null;

  const getHint = () => {
    switch(task.type) {
      case 'decToFrac': return "Zapiš jako zlomek, např. 1/2";
      case 'fracToDec': return "Zapiš jako desetinné číslo, např. 0,5";
      case 'mixedToFrac': return "Zapiš jako nepravý zlomek, např. 3/2";
      case 'fracToMixed': return "Zapiš jako smíšené číslo (celá část, mezera, zlomek), např. 1 1/2";
      default: return "";
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-6 min-h-[220px]">
      <div className="flex items-center space-x-8">
        <div className="w-36 h-36 bg-white border-2 border-slate-100 rounded-[2rem] shadow-lg flex items-center justify-center text-4xl font-black p-4">
          <RationalDisplay display={task.question.display} />
        </div>
        <ArrowLeftRight size={40} className="text-slate-300" />
        
        {difficulty === Difficulty.EASY ? (
          <div className="flex space-x-4">
            {task.options?.map((opt, i) => (
              <button 
                key={i} 
                disabled={showCorrections} 
                onClick={() => onAnswerChange(opt)} 
                className={`px-8 py-4 rounded-2xl border-2 font-black text-2xl transition-all shadow-md ${userAnswer === opt ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-100 bg-white hover:border-blue-100'} ${showCorrections && opt === task.correctAnswer ? 'border-green-500 bg-green-50 text-green-700' : ''} ${showCorrections && userAnswer === opt && opt !== task.correctAnswer ? 'border-red-500 bg-red-50 text-red-700' : ''}`}
              >
                <RationalDisplay display={opt} />
              </button>
            ))}
          </div>
        ) : (
          <div className="relative">
            <input 
              type="text" 
              value={userAnswer} 
              onChange={(e) => onAnswerChange(e.target.value)} 
              disabled={showCorrections} 
              autoFocus 
              placeholder="Výsledek..." 
              className={`w-72 h-20 text-center text-2xl font-black rounded-3xl border-4 transition-all outline-none ${isCorrect === true ? 'border-green-500 bg-green-50 text-green-700' : isCorrect === false ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-100 shadow-inner focus:border-blue-400 focus:bg-white'}`} 
            />
            {showCorrections && !isCorrect && (
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-green-600 font-bold text-sm whitespace-nowrap bg-green-50 px-3 py-1 rounded-full border border-green-100 z-50">
                Správně: {task.correctAnswer}
              </div>
            )}
          </div>
        )}
      </div>
      
      {!showCorrections && difficulty !== Difficulty.EASY && (
        <div className="bg-slate-100/50 px-4 py-2 rounded-2xl border border-slate-200/50">
          <p className="text-slate-500 text-xs font-bold italic text-center">
            <span className="text-slate-400 not-italic mr-1">Nápověda:</span> {getHint()}
          </p>
        </div>
      )}
    </div>
  );
};

// --- Main App Component ---

export default function App() {
  const [mode, setMode] = useState<Mode>(Mode.MENU);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.EASY);
  const [tasks, setTasks] = useState<(AxisTask | CompareTask | ConvertTask)[]>([]);
  const [currentTaskIdx, setCurrentTaskIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<any[]>([]);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const [isEvaluated, setIsEvaluated] = useState(false);
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean | null>(null);
  const [failedTasks, setFailedTasks] = useState<number[]>([]);
  const [isRetrying, setIsRetrying] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [history, setHistory] = useState<TestResult[]>([]);
  const [isNamingMode, setIsNamingMode] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('test_history');
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  const handleGoHome = useCallback(() => {
    setIsNamingMode(false); setShowSummary(false); setIsEvaluated(false); setIsRetrying(false);
    setAdminLoggedIn(false); setCurrentTaskIdx(0); setScore({ correct: 0, wrong: 0 });
    setFailedTasks([]); setStudentName(''); setMode(Mode.MENU); setLastAnswerCorrect(null);
  }, []);

  const prepareSession = (newMode: Mode, diff: Difficulty) => {
    if (newMode === Mode.TEST) { setIsNamingMode(true); setDifficulty(Difficulty.MEDIUM); }
    else startSession(newMode, diff, "Anonym");
  };

  const startSession = useCallback(async (newMode: Mode, diff: Difficulty, name: string) => {
    let newTasks: (AxisTask | CompareTask | ConvertTask)[] = [];
    if (newMode === Mode.PRACTICE_AXIS) newTasks = generateAxisTasks(diff, 20);
    else if (newMode === Mode.PRACTICE_COMPARE) newTasks = generateCompareTasks(diff, 20);
    else if (newMode === Mode.PRACTICE_CONVERT) newTasks = generateConvertTasks(diff, 20);
    else if (newMode === Mode.PRACTICE_MIXED) newTasks = generateMixedTasks(diff, 20);
    else if (newMode === Mode.TEST) {
      const p1 = generateAxisTasks(Difficulty.MEDIUM, 5);
      const p2 = generateCompareTasks(Difficulty.MEDIUM, 5);
      const p3 = generateConvertTasks(Difficulty.MEDIUM, 5);
      const p4 = generateMixedTasks(Difficulty.MEDIUM, 5);
      newTasks = [...p1, ...p2, ...p3, ...p4].sort(() => Math.random() - 0.5);
    }

    setMode(newMode); 
    setDifficulty(diff); 
    setTasks(newTasks); 
    setCurrentTaskIdx(0);
    
    // Correctly initialize state based on task structure
    const initAnswers = newTasks.map(t => {
      if ('range' in t) return [null, null, null, null];
      if ('correctOperator' in t) return null;
      return '';
    });
    setUserAnswers(initAnswers);

    setScore({ correct: 0, wrong: 0 }); 
    setIsEvaluated(false); 
    setFailedTasks([]);
    setIsRetrying(false); 
    setShowSummary(false); 
    setIsNamingMode(false); 
    setStudentName(name);
    setLastAnswerCorrect(null);
  }, []);

  const currentTask = tasks[currentTaskIdx];

  const evaluateTask = async () => {
    if (!currentTask) return;
    let isCorrect = false;
    const ans = userAnswers[currentTaskIdx];
    if ('range' in currentTask) {
      const answersArr = ans || [null, null, null, null];
      isCorrect = answersArr.every((v: any, i: number) => v === (currentTask as AxisTask).slots[i].value);
    } else if ('correctOperator' in currentTask) {
      isCorrect = ans === (currentTask as CompareTask).correctOperator;
    } else if ('correctAnswer' in currentTask) {
      const normInput = (ans || "").toString().replace(/\s+/g, ' ').trim().replace('.', ',');
      const normCorrect = (currentTask as ConvertTask).correctAnswer.replace(/\s+/g, ' ').trim().replace('.', ',');
      isCorrect = normInput === normCorrect;
    }
    
    setLastAnswerCorrect(isCorrect);
    if (isCorrect) setScore(p => ({ ...p, correct: p.correct + 1 }));
    else { setScore(p => ({ ...p, wrong: p.wrong + 1 })); setFailedTasks(p => [...p, currentTaskIdx]); }
    setIsEvaluated(true);
  };

  const nextTask = async () => {
    if (currentTaskIdx < tasks.length - 1) { 
      setCurrentTaskIdx(p => p + 1); 
      setIsEvaluated(false); 
      setLastAnswerCorrect(null);
    }
    else {
      if (mode === Mode.TEST) {
        setIsSaving(true); const grade = getGrade(score.wrong);
        await saveResult({ studentName: studentName || "Anonym", mode: 'Test', correct: score.correct, total: tasks.length, errors: score.wrong, grade: grade });
        setHistory(JSON.parse(localStorage.getItem('test_history') || '[]')); setIsSaving(false);
      }
      setShowSummary(true);
    }
  };

  if (isNamingMode) return (
    <div className="min-h-screen p-4 flex items-center justify-center bg-slate-50">
      <div className="max-w-sm w-full bg-white p-8 rounded-3xl shadow-xl border border-slate-100 text-center">
        <button onClick={handleGoHome} className="mb-6 text-slate-400 hover:text-slate-600 flex items-center text-sm font-bold transition"><Home size={18} className="mr-2" /> Zpět</button>
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6 mx-auto"><User size={32} /></div>
        <h2 className="text-xl font-black mb-2">Jméno žáka</h2>
        <input type="text" placeholder="Tvé jméno..." className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl outline-none focus:border-blue-400 focus:bg-white transition mb-6 text-lg font-bold" value={studentName} onChange={(e) => setStudentName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && studentName.trim()) startSession(Mode.TEST, Difficulty.MEDIUM, studentName); }} />
        <button disabled={!studentName.trim()} onClick={() => startSession(Mode.TEST, Difficulty.MEDIUM, studentName)} className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-black text-lg hover:bg-blue-700 disabled:bg-slate-200 transition shadow-lg">Spustit test</button>
      </div>
    </div>
  );

  if (mode === Mode.MENU) return (
    <div className="min-h-screen p-4 md:p-8 flex items-center justify-center bg-slate-50">
      <div className="max-w-5xl w-full">
        <header className="text-center mb-8 md:mb-12">
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-2">Racionální čísla hravě</h1>
          <p className="text-base text-slate-500 font-bold uppercase tracking-widest opacity-70">Procvičování a testování</p>
        </header>
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { m: Mode.PRACTICE_AXIS, i: <ChevronRight />, c: 'blue', t: 'Číselná osa' },
            { m: Mode.PRACTICE_COMPARE, i: <Settings />, c: 'emerald', t: 'Porovnávání' },
            { m: Mode.PRACTICE_CONVERT, i: <ArrowLeftRight />, c: 'amber', t: 'Převody' },
            { m: Mode.PRACTICE_MIXED, i: <Layers />, c: 'indigo', t: 'Smíšená č.' }
          ].map((item) => (
            <div key={item.m} className="bg-white p-6 rounded-3xl shadow-md border border-slate-100 flex flex-col items-center hover:shadow-xl transition-all group">
              <div className={`w-14 h-14 bg-${item.c}-50 rounded-2xl flex items-center justify-center text-${item.c}-600 mb-4 group-hover:bg-${item.c}-600 group-hover:text-white transition-all`}>{item.i}</div>
              <h2 className="text-lg font-black mb-1">{item.t}</h2>
              <div className="w-full space-y-2 mt-auto">
                {Object.values(Difficulty).map(d => <button key={d} onClick={() => prepareSession(item.m, d)} className={`w-full py-2 rounded-xl border-2 border-slate-50 text-slate-700 font-black hover:bg-${item.c}-50 transition text-xs`}>{d}</button>)}
              </div>
            </div>
          ))}
          <div className="bg-slate-900 p-6 rounded-3xl shadow-xl flex flex-col items-center hover:shadow-2xl transition-all">
            <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center text-white mb-4"><Trophy size={28} /></div>
            <h2 className="text-lg font-black mb-1 text-white">Souhrnný Test</h2>
            <button onClick={() => prepareSession(Mode.TEST, Difficulty.MEDIUM)} className="w-full py-3 px-6 bg-white text-slate-900 rounded-xl font-black hover:bg-slate-100 transition shadow-lg text-sm mt-auto">Spustit Test</button>
          </div>
        </div>
        <button onClick={() => setMode(Mode.ADMIN)} className="mt-8 mx-auto flex items-center text-slate-400 hover:text-slate-600 transition text-xs font-bold uppercase tracking-widest"><Settings size={18} className="mr-2" /> Administrace</button>
      </div>
    </div>
  );

  if (mode === Mode.ADMIN) return (
    <div className="min-h-screen p-4 bg-slate-50">
      <div className="max-w-6xl mx-auto flex items-center justify-between mb-6 no-print">
        <button onClick={handleGoHome} className="flex items-center text-slate-600 font-black hover:text-black p-3 transition-all bg-white rounded-xl shadow-sm border border-slate-100 text-sm"><Home size={20} className="mr-2" /> Domů</button>
        {adminLoggedIn && <div className="text-emerald-600 font-bold bg-emerald-50 px-4 py-1.5 rounded-full border border-emerald-100 text-xs flex items-center gap-2"><Cloud size={16} /> Online synchronizace</div>}
      </div>
      {!adminLoggedIn ? <AdminLogin onLogin={() => setAdminLoggedIn(true)} /> : (
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-6 no-print">
            <h1 className="text-2xl font-black flex items-center gap-3"><Settings size={28} className="text-slate-700" /> Výsledky</h1>
            <div className="flex space-x-3">
              <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white rounded-xl font-black hover:bg-blue-700 transition shadow-md text-sm flex items-center"><FileDown size={18} className="mr-2" /> PDF</button>
              <button onClick={() => { if (confirm('Smazat vše?')) { localStorage.removeItem('test_history'); setHistory([]); } }} className="px-4 py-2 bg-red-600 text-white rounded-xl font-black hover:bg-red-700 transition shadow-md text-sm flex items-center"><Trash2 size={18} className="mr-2" /> Smazat</button>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-black tracking-widest"><tr><th className="px-6 py-4">Jméno</th><th className="px-6 py-4">Datum</th><th className="px-6 py-4">Mód</th><th className="px-6 py-4 text-center">Body</th><th className="px-6 py-4 text-center">Chyby</th><th className="px-6 py-4 text-center">Známka</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{history.map(item => (<tr key={item.id} className="hover:bg-slate-50 transition"><td className="px-6 py-4 font-black text-slate-800">{item.studentName}</td><td className="px-6 py-4 text-slate-500 text-xs">{item.date}</td><td className="px-6 py-4 font-bold text-slate-600">{item.mode}</td><td className="px-6 py-4 text-center text-emerald-600 font-black">{item.correct} / {item.total}</td><td className="px-6 py-4 text-center text-red-600 font-black">{item.errors}</td><td className="px-6 py-4 text-center"><span className={`px-4 py-1 rounded-lg font-black text-xs ${item.grade === 1 ? 'bg-green-100 text-green-700' : item.grade >= 4 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>{item.grade}</span></td></tr>))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  if (showSummary) return (
    <div className="min-h-screen p-4 flex items-center justify-center bg-slate-50">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-2xl border border-slate-100 text-center">
        <div className="mb-6 flex justify-center"><CheckCircle2 className="w-20 h-20 text-green-500" /></div>
        <h1 className="text-2xl font-black mb-1">Výsledek testu</h1>
        <p className="text-slate-400 mb-8 font-black">{studentName}</p>
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-emerald-50 p-6 rounded-2xl border-2 border-emerald-100 text-emerald-600 font-black text-4xl">{score.correct}</div>
          <div className="bg-red-50 p-6 rounded-2xl border-2 border-red-100 text-red-600 font-black text-4xl">{score.wrong}</div>
        </div>
        <button onClick={handleGoHome} className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-black hover:bg-slate-200 transition">Zpět do menu</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-h-screen overflow-hidden">
      <header className="sticky top-0 z-[100] bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm">
        <button onClick={handleGoHome} className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 flex items-center justify-center cursor-pointer"><Home size={28} /></button>
        <div className="flex-1 text-center px-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{isRetrying ? 'Oprava' : mode === Mode.TEST ? studentName : 'Procvičování'}</div>
          <div className="text-xl font-black text-slate-900 tracking-tight">{currentTaskIdx + 1} / {tasks.length}</div>
        </div>
        <div className="flex space-x-2">
          <div className="flex items-center text-emerald-600 bg-emerald-50 px-3 py-1 rounded-xl text-sm font-black border border-emerald-100">{score.correct}</div>
          <div className="flex items-center text-red-600 bg-red-50 px-3 py-1 rounded-xl text-sm font-black border border-red-100">{score.wrong}</div>
        </div>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 max-w-5xl mx-auto w-full relative z-10 overflow-hidden">
        <h2 className="text-lg font-black text-slate-700 mb-4 text-center">{'range' in currentTask ? 'Doplň čísla na osu' : ('correctOperator' in currentTask ? 'Porovnej čísla' : 'Převeď číslo')}</h2>
        <div className="w-full bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 mb-6">
          {'range' in currentTask ? <NumberLine task={currentTask as AxisTask} userAnswers={userAnswers[currentTaskIdx]} onDrop={(i, v) => { const n = [...userAnswers]; n[currentTaskIdx] = [...(n[currentTaskIdx] || [null,null,null,null])]; n[currentTaskIdx][i] = v; setUserAnswers(n); }} onRemove={(i) => { const n = [...userAnswers]; n[currentTaskIdx][i] = null; setUserAnswers(n); }} showCorrections={isEvaluated} /> :
           'correctOperator' in currentTask ? <Comparison task={currentTask as CompareTask} userOp={userAnswers[currentTaskIdx]} onDrop={(op) => { const n = [...userAnswers]; n[currentTaskIdx] = op; setUserAnswers(n); }} onRemove={() => { const n = [...userAnswers]; n[currentTaskIdx] = null; setUserAnswers(n); }} showCorrections={isEvaluated} /> :
           <Conversion task={currentTask as ConvertTask} userAnswer={userAnswers[currentTaskIdx] || ''} onAnswerChange={(v) => { const n = [...userAnswers]; n[currentTaskIdx] = v; setUserAnswers(n); }} difficulty={difficulty} showCorrections={isEvaluated} />}
        </div>
        {!isEvaluated ? (
          <div className="flex flex-wrap justify-center gap-3">
            {'range' in currentTask ? (currentTask as AxisTask).options.map((opt, i) => (<div key={i} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', opt.value.toString())} className="drag-item min-w-[4rem] px-5 py-3 bg-white border-2 border-slate-200 rounded-2xl text-xl font-black shadow-md flex items-center justify-center hover:border-blue-500 hover:text-blue-600 transition-all"><RationalDisplay display={opt.display} /></div>)) :
             'correctOperator' in currentTask ? ['<', '>', '='].map(op => (<div key={op} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', op)} className="drag-item w-20 h-20 bg-white border-2 border-slate-100 rounded-2xl flex items-center justify-center text-4xl font-black hover:border-emerald-500 transition-all shadow-md">{op}</div>)) :
             <div className="text-slate-400 italic text-sm">Zapiš výsledek do pole výše.</div>}
          </div>
        ) : (
          <div className={`px-10 py-4 rounded-3xl border-2 flex items-center text-xl font-black animate-in fade-in zoom-in ${lastAnswerCorrect === false ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700'}`}>
            {lastAnswerCorrect === false ? <div className="flex items-center"><XCircle size={28} className="mr-3" /> Chyba!</div> : <div className="flex items-center"><CheckCircle2 size={28} className="mr-3" /> Výborně!</div>}
          </div>
        )}
      </main>
      <footer className="p-4 flex justify-center bg-white border-t border-slate-100 relative z-20">
        {!isEvaluated ? <button onClick={evaluateTask} className="px-16 py-3.5 bg-slate-900 text-white rounded-xl font-black text-xl shadow-lg transition-all hover:scale-105 active:scale-95">Vyhodnotit</button> :
        <button onClick={nextTask} disabled={isSaving} className="px-16 py-3.5 bg-blue-600 text-white rounded-xl font-black text-xl hover:bg-blue-700 transition-all hover:scale-105 shadow-lg shadow-blue-100">{isSaving ? 'Ukládání...' : currentTaskIdx === tasks.length - 1 ? 'Dokončit' : 'Další'}</button>}
      </footer>
    </div>
  );
}
