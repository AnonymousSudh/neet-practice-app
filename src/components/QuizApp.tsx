'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { ChapterData, OptionKey, QuizMode } from '@/types/quiz';
import type { SectionSummary } from '@/lib/chapters';
import SplashScreen from '@/splash/SplashScreen';

interface QuizAppProps {
  initialData: ChapterData;
  sections?: SectionSummary[];
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export default function QuizApp({ initialData, sections = [] }: QuizAppProps) {
  const [showSplash, setShowSplash] = useState(true);
  const [view, setView] = useState<'sections' | 'chapters' | 'setup' | 'quiz'>(
    sections.length > 0 ? 'sections' : 'quiz'
  );
  const [selectedSection, setSelectedSection] = useState<SectionSummary | null>(
    sections[0] ?? null
  );
  const [chapter, setChapter] = useState<ChapterData>(initialData);
  const [activeSlug, setActiveSlug] = useState<string | undefined>(undefined);
  const [showChapterDrawer, setShowChapterDrawer] = useState(false);
  const [chapterSearch, setChapterSearch] = useState('');
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [mode, setMode] = useState<QuizMode>('practice');
  const [examMinutes, setExamMinutes] = useState<number>(30);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(30 * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, OptionKey>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const questions = chapter.questions;
  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;

  // Countdown timer for exam mode
  useEffect(() => {
    if (view !== 'quiz' || mode !== 'exam' || examSubmitted || showSummary) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setExamSubmitted(true);
          setShowSummary(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, mode, examSubmitted, showSummary]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const resetQuiz = useCallback((newMode?: QuizMode) => {
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setExamSubmitted(false);
    setShowSummary(false);
    setElapsedSeconds(0);
    setRemainingSeconds(examMinutes * 60);
    if (newMode) setMode(newMode);
  }, [examMinutes]);

  const chapters = selectedSection?.chapters ?? [];

  const handleSelectChapter = async (sectionId: string, slug: string) => {
    setLoadingChapter(true);
    setUploadError(null);
    try {
      const res = await fetch(
        `/api/chapters/${encodeURIComponent(slug)}?section=${encodeURIComponent(sectionId)}`
      );
      if (!res.ok) throw new Error('Failed to load chapter');
      const data = (await res.json()) as ChapterData;
      setChapter(data);
      setActiveSlug(slug);
      setShowChapterDrawer(false);
      setView('setup');
      resetQuiz();
    } catch {
      setUploadError('Could not load selected chapter.');
    } finally {
      setLoadingChapter(false);
    }
  };

  const handleSelectOption = useCallback(
    (option: OptionKey) => {
      if (!currentQuestion) return;
      if (mode === 'practice' && answers[currentQuestion.id]) return;
      if (mode === 'exam' && examSubmitted) return;

      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
    },
    [currentQuestion, mode, answers, examSubmitted]
  );

  const toggleFlag = (questionId: number) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleFileUpload = (file: File) => {
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string) as ChapterData;
        if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
          setUploadError('Invalid JSON: "questions" array is missing or empty.');
          return;
        }
        setChapter(parsed);
        resetQuiz();
      } catch {
        setUploadError('Could not parse JSON file. Please check the file format.');
      }
    };
    reader.readAsText(file);
  };

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (zoomedImage) {
        if (e.key === 'Escape') setZoomedImage(null);
        return;
      }
      if (showSummary) return;
      if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        handleSelectOption(OPTION_KEYS[Number(e.key) - 1]);
      } else if (['a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'].includes(e.key)) {
        handleSelectOption(e.key.toUpperCase() as OptionKey);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalQuestions, handleSelectOption, zoomedImage, showSummary]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correct_answer).length;
  const incorrectCount = answeredCount - correctCount;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const isRevealed =
    currentQuestion &&
    ((mode === 'practice' && Boolean(answers[currentQuestion.id])) ||
      (mode === 'exam' && examSubmitted));

  const retryIncorrect = () => {
    const incorrectQs = chapter.questions.filter((q) => answers[q.id] !== q.correct_answer);
    if (incorrectQs.length === 0) return;
    setChapter({
      ...chapter,
      questions: incorrectQs,
      total_questions: incorrectQs.length,
    });
    resetQuiz('practice');
  };

  const startQuiz = () => {
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setExamSubmitted(false);
    setShowSummary(false);
    setRemainingSeconds(examMinutes * 60);
    setView('quiz');
  };

  if (view === 'sections' && sections.length > 0) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden">
        {showSplash && <SplashScreen onContinue={() => setShowSplash(false)} />}

        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-xs">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                NEET PG Test Series
              </h1>
              <p className="text-xs text-slate-500">
                {sections.length} {sections.length === 1 ? 'Section' : 'Sections'} • Choose a section to start
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleFileUpload(file);
                    setView('setup');
                  }
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              >
                Load Custom JSON
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {sections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => {
                  setSelectedSection(sec);
                  setChapterSearch('');
                  setView('chapters');
                }}
                className="text-left bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-indigo-400 hover:shadow-md transition flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Section
                  </span>
                  <h2 className="mt-3 text-xl font-bold text-slate-900">{sec.name}</h2>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {sec.chapterCount} Chapters
                  </span>
                  <span className="text-indigo-600 font-semibold">Open →</span>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (view === 'chapters' && chapters.length > 0) {
    const filteredChapters = chapters.filter(
      (c) =>
        c.chapter_name.toLowerCase().includes(chapterSearch.toLowerCase()) ||
        String(c.chapter_id).includes(chapterSearch.trim())
    );

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden">
        {showSplash && <SplashScreen onContinue={() => setShowSplash(false)} />}

        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-xs">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView('sections')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              >
                ← Sections
              </button>
              <div>
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  {selectedSection?.name ?? 'Test Series'}
                </h1>
                <p className="text-xs text-slate-500">
                  {chapters.length} Chapters • Select a chapter to begin
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleFileUpload(file);
                    setView('setup');
                  }
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
              >
                Load Custom JSON
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1">
          <div className="mb-5">
            <input
              type="text"
              value={chapterSearch}
              onChange={(e) => setChapterSearch(e.target.value)}
              placeholder="Search chapters by name or number..."
              className="w-full max-w-md px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-white shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredChapters.map((c) => (
              <button
                key={c.slug}
                disabled={loadingChapter}
                onClick={() => handleSelectChapter(c.section, c.slug)}
                className="text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-400 hover:shadow-md transition flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Chapter {c.chapter_id}
                  </span>
                  <h2 className="mt-2.5 text-base font-bold text-slate-900 leading-snug">
                    {c.chapter_name}
                  </h2>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {c.total_questions} Questions
                  </span>
                  <span className="text-indigo-600 font-semibold">Start →</span>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (view === 'setup') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-4">
        {showSplash && <SplashScreen onContinue={() => setShowSplash(false)} />}

        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
          {chapters.length > 0 && (
            <button
              onClick={() => setView('chapters')}
              className="text-xs font-semibold text-indigo-600 hover:underline mb-4 cursor-pointer"
            >
              ← Back to All Chapters
            </button>
          )}

          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            Chapter {chapter.chapter_id}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{chapter.chapter_name}</h1>

          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-sm text-slate-600 font-medium">Total Questions</span>
            <span className="text-xl font-bold text-indigo-700">{totalQuestions}</span>
          </div>

          <div className="mt-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Select Mode
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMode('practice')}
                className={`p-3.5 rounded-xl border-2 text-left transition cursor-pointer ${
                  mode === 'practice'
                    ? 'border-indigo-600 bg-indigo-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">Practice Mode</div>
                <div className="text-xs text-slate-500 mt-0.5">Instant answers & no timer</div>
              </button>

              <button
                onClick={() => setMode('exam')}
                className={`p-3.5 rounded-xl border-2 text-left transition cursor-pointer ${
                  mode === 'exam'
                    ? 'border-indigo-600 bg-indigo-50/70'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">Exam Mode</div>
                <div className="text-xs text-slate-500 mt-0.5">Timed test, results at end</div>
              </button>
            </div>
          </div>

          {mode === 'exam' && (
            <div className="mt-5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Exam Time Limit (Minutes)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {[15, 30, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => setExamMinutes(mins)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      examMinutes === mins
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={300}
                value={examMinutes}
                onChange={(e) => setExamMinutes(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Custom minutes"
              />
            </div>
          )}

          <button
            onClick={startQuiz}
            className="mt-6 w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition cursor-pointer"
          >
            Start {mode === 'exam' ? `Exam (${examMinutes} min)` : 'Practice'} →
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-600">No questions available.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col overflow-x-hidden">
      {showSplash && <SplashScreen onContinue={() => setShowSplash(false)} />}
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Chapter {chapter.chapter_id}
              </span>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                {chapter.chapter_name}
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {answeredCount} of {totalQuestions} answered • {correctCount} correct ({accuracy}%)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode Switcher */}
            <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
              <button
                onClick={() => resetQuiz('practice')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                  mode === 'practice'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Practice
              </button>
              <button
                onClick={() => resetQuiz('exam')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                  mode === 'exam'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exam {mode === 'exam' && `(${formatTime(remainingSeconds)})`}
              </button>
            </div>

            {/* Test Series Chapters */}
            {chapters.length > 0 && (
              <button
                onClick={() => setView('chapters')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition cursor-pointer"
              >
                ← Chapters
              </button>
            )}

            {/* Load JSON */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
            >
              Load JSON
            </button>

            <button
              onClick={() => setShowSummary((s) => !s)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer"
            >
              {showSummary ? 'Back to Quiz' : 'Summary'}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-100 w-full">
          <div
            className="h-1 bg-indigo-600 transition-all duration-300"
            style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
          />
        </div>
      </header>

      {uploadError && (
        <div className="max-w-6xl mx-auto w-full px-4 mt-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg text-sm flex justify-between items-center">
            <span>{uploadError}</span>
            <button onClick={() => setUploadError(null)} className="font-bold ml-4">
              ×
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1">
        {showSummary ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 md:p-8 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900">Session Summary</h2>
            <p className="text-sm text-slate-500 mt-1">{chapter.chapter_name}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Total</div>
                <div className="text-2xl font-bold text-slate-900">{totalQuestions}</div>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-xs text-emerald-700">Correct</div>
                <div className="text-2xl font-bold text-emerald-700">{correctCount}</div>
              </div>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-xs text-rose-700">Incorrect</div>
                <div className="text-2xl font-bold text-rose-700">{incorrectCount}</div>
              </div>
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-xs text-indigo-700">Accuracy</div>
                <div className="text-2xl font-bold text-indigo-700">{accuracy}%</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => resetQuiz()}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
              >
                Restart Chapter
              </button>
              {incorrectCount > 0 && (
                <button
                  onClick={retryIncorrect}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium cursor-pointer"
                >
                  Retry Incorrect ({incorrectCount})
                </button>
              )}
              <button
                onClick={() => setShowSummary(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
              >
                Review Questions
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {/* Mobile Question Strip (visible below lg) */}
            <div className="lg:hidden bg-white rounded-xl border border-slate-200 shadow-xs p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600">
                  Questions ({answeredCount}/{totalQuestions})
                </span>
                {mode === 'exam' && !examSubmitted && (
                  <button
                    onClick={() => {
                      setExamSubmitted(true);
                      setShowSummary(true);
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Submit Exam
                  </button>
                )}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {questions.map((q, idx) => {
                  const ans = answers[q.id];
                  const isCurrent = idx === currentIndex;
                  const showStatus = mode === 'practice' || examSubmitted;

                  let btnClass = 'bg-slate-100 text-slate-700 border-slate-200';
                  if (ans) {
                    if (showStatus) {
                      btnClass =
                        ans === q.correct_answer
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border-rose-300';
                    } else {
                      btnClass = 'bg-indigo-100 text-indigo-800 border-indigo-300';
                    }
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIndex(idx)}
                      className={`relative shrink-0 w-9 h-9 rounded-lg border text-xs font-semibold transition cursor-pointer ${btnClass} ${
                        isCurrent ? 'ring-2 ring-indigo-600 ring-offset-1' : ''
                      }`}
                    >
                      {idx + 1}
                      {flagged[q.id] && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 border border-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Card */}
            <div className="lg:col-span-8 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Question {currentIndex + 1} of {totalQuestions}
                  </span>
                  <button
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                      flagged[currentQuestion.id]
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {flagged[currentQuestion.id] ? '★ Flagged' : '☆ Flag'}
                  </button>
                </div>

                <h2 className="text-lg md:text-xl font-semibold text-slate-900 leading-relaxed">
                  {currentQuestion.question}
                </h2>

                {currentQuestion.question_image && (
                  <div className="mt-4">
                    <img
                      src={currentQuestion.question_image}
                      alt="Question visual"
                      onClick={() => setZoomedImage(currentQuestion.question_image)}
                      className="max-h-72 rounded-xl border border-slate-200 cursor-zoom-in object-contain bg-white"
                    />
                  </div>
                )}

                {/* Options */}
                <div className="mt-6 space-y-3">
                  {OPTION_KEYS.map((key) => {
                    const selected = answers[currentQuestion.id] === key;
                    const isCorrect = currentQuestion.correct_answer === key;

                    let cardStyle =
                      'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40';
                    let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-200';

                    if (isRevealed) {
                      if (isCorrect) {
                        cardStyle = 'border-emerald-500 bg-emerald-50/70';
                        badgeStyle = 'bg-emerald-600 text-white border-emerald-600';
                      } else if (selected && !isCorrect) {
                        cardStyle = 'border-rose-500 bg-rose-50/70';
                        badgeStyle = 'bg-rose-600 text-white border-rose-600';
                      } else {
                        cardStyle = 'border-slate-200 bg-slate-50/50 opacity-75';
                      }
                    } else if (selected) {
                      cardStyle = 'border-indigo-600 bg-indigo-50';
                      badgeStyle = 'bg-indigo-600 text-white border-indigo-600';
                    }

                    return (
                      <button
                        key={key}
                        onClick={() => handleSelectOption(key)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3.5 cursor-pointer ${cardStyle}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${badgeStyle}`}
                        >
                          {key}
                        </span>
                        <span className="text-sm md:text-base text-slate-800 leading-snug">
                          {currentQuestion.options[key]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Explanation */}
                {isRevealed && (
                  <div className="mt-6 p-5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                          answers[currentQuestion.id] === currentQuestion.correct_answer
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {answers[currentQuestion.id] === currentQuestion.correct_answer
                          ? 'Correct'
                          : answers[currentQuestion.id]
                          ? `Incorrect (Answer: ${currentQuestion.correct_answer})`
                          : `Answer: ${currentQuestion.correct_answer}`}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Explanation
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {currentQuestion.explanation}
                    </p>

                    {currentQuestion.explanation_images &&
                      currentQuestion.explanation_images.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {currentQuestion.explanation_images.map((imgSrc, idx) => (
                            <img
                              key={idx}
                              src={imgSrc}
                              alt={`Explanation ${idx + 1}`}
                              onClick={() => setZoomedImage(imgSrc)}
                              className="rounded-lg border border-slate-200 bg-white max-h-64 w-full object-contain cursor-zoom-in hover:opacity-95 transition"
                            />
                          ))}
                        </div>
                      )}
                  </div>
                )}

                {/* Prev / Next Controls */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    disabled={currentIndex === 0}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    ← Previous
                  </button>

                  {mode === 'exam' && !examSubmitted && currentIndex === totalQuestions - 1 ? (
                    <button
                      onClick={() => {
                        setExamSubmitted(true);
                        setShowSummary(true);
                      }}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      Submit Exam
                    </button>
                  ) : (
                    <button
                      onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}
                      disabled={currentIndex === totalQuestions - 1}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Next →
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Question Palette (Desktop) */}
            <aside className="hidden lg:block lg:col-span-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sticky top-24">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-800">Question Palette</h3>
                  {mode === 'exam' && !examSubmitted && (
                    <button
                      onClick={() => {
                        setExamSubmitted(true);
                        setShowSummary(true);
                      }}
                      className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Submit Exam
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const isCurrent = idx === currentIndex;
                    const showStatus = mode === 'practice' || examSubmitted;

                    let btnClass = 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
                    if (ans) {
                      if (showStatus) {
                        btnClass =
                          ans === q.correct_answer
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border-rose-300';
                      } else {
                        btnClass = 'bg-indigo-100 text-indigo-800 border-indigo-300';
                      }
                    }

                    return (
                      <button
                        key={q.id}
                        onClick={() => setCurrentIndex(idx)}
                        className={`relative h-10 rounded-lg border text-xs font-semibold transition cursor-pointer ${btnClass} ${
                          isCurrent ? 'ring-2 ring-indigo-600 ring-offset-1' : ''
                        }`}
                      >
                        {idx + 1}
                        {flagged[q.id] && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                  <p>Shortcuts: Keys A–D or 1–4 to answer, ← / → to navigate.</p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Test Series Chapter Drawer */}
      {showChapterDrawer && (
        <div
          onClick={() => setShowChapterDrawer(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Surgery Test Series</h2>
                <p className="text-xs text-slate-500">{chapters.length} chapters available</p>
              </div>
              <button
                onClick={() => setShowChapterDrawer(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 font-bold cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-3 border-b border-slate-100">
              <input
                type="text"
                value={chapterSearch}
                onChange={(e) => setChapterSearch(e.target.value)}
                placeholder="Search chapters..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {chapters
                .filter(
                  (c) =>
                    c.chapter_name.toLowerCase().includes(chapterSearch.toLowerCase()) ||
                    String(c.chapter_id).includes(chapterSearch.trim())
                )
                .map((c) => {
                  const isActive = c.slug === activeSlug;
                  return (
                    <button
                      key={c.slug}
                      disabled={loadingChapter}
                      onClick={() => handleSelectChapter(c.section, c.slug)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-indigo-600">
                          Chapter {c.chapter_id}
                        </div>
                        <div className="text-sm font-medium truncate">{c.chapter_name}</div>
                      </div>
                      <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        {c.total_questions} Qs
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={zoomedImage}
            alt="Zoomed"
            className="max-w-full max-h-[90vh] rounded-xl bg-white p-2 object-contain"
          />
        </div>
      )}
    </div>
  );
}
