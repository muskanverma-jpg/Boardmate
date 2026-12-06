import React, { useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { PomodoroSettings, Subject } from '../types/boardmate';

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface PomodoroRuntimeState {
  phase: PomodoroPhase;
  secondsLeft: number;
  running: boolean;
  completedFocusCount: number;
  selectedSubject: string;
}

interface PomodoroSubViewProps {
  settings: PomodoroSettings;
  runtime: PomodoroRuntimeState;
  subjects: Subject[];
  onToggleRun: () => void;
  onReset: () => void;
  onSkipPhase: () => void;
  onSwitchPhase: (phase: PomodoroPhase) => void;
  onChangeSubject: (subjectName: string) => void;
  onUpdateSettings: (next: PomodoroSettings) => void;
}

export function PomodoroSubView({
  settings,
  runtime,
  subjects,
  onToggleRun,
  onReset,
  onSkipPhase,
  onSwitchPhase,
  onChangeSubject,
  onUpdateSettings,
}: PomodoroSubViewProps) {
  const [focusInput, setFocusInput] = useState(String(settings.focusMinutes));
  const [shortInput, setShortInput] = useState(String(settings.shortBreakMinutes));
  const [longInput, setLongInput] = useState(String(settings.longBreakMinutes));
  const [intervalInput, setIntervalInput] = useState(String(settings.sessionsBeforeLongBreak));
  const [settingsMsg, setSettingsMsg] = useState('');

  const totalPhaseSeconds =
    runtime.phase === 'focus'
      ? settings.focusMinutes * 60
      : runtime.phase === 'shortBreak'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;

  const progressFraction =
    totalPhaseSeconds > 0
      ? Math.min(1, Math.max(0, (totalPhaseSeconds - runtime.secondsLeft) / totalPhaseSeconds))
      : 0;

  const mins = Math.floor(runtime.secondsLeft / 60);
  const secs = runtime.secondsLeft % 60;

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressFraction);

  const subjectOptions = Array.from(
    new Set([...subjects.map((s) => s.name), 'General'])
  );

  function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const f = Math.min(120, Math.max(5, Number(focusInput) || 25));
    const s = Math.min(30, Math.max(1, Number(shortInput) || 5));
    const l = Math.min(60, Math.max(5, Number(longInput) || 15));
    const interval = Math.min(8, Math.max(2, Number(intervalInput) || 4));
    setFocusInput(String(f));
    setShortInput(String(s));
    setLongInput(String(l));
    setIntervalInput(String(interval));

    onUpdateSettings({
      ...settings,
      focusMinutes: f,
      shortBreakMinutes: s,
      longBreakMinutes: l,
      sessionsBeforeLongBreak: interval,
    });
    setSettingsMsg('Timer durations saved.');
    window.setTimeout(() => setSettingsMsg(''), 2500);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Timer Card */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center text-center">
        {/* Phase Selector */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {(
            [
              { id: 'focus', label: 'Focus' },
              { id: 'shortBreak', label: 'Short Break' },
              { id: 'longBreak', label: 'Long Break' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSwitchPhase(p.id)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                runtime.phase === p.id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* SVG Circular Timer */}
        <div className="relative w-56 h-56 my-6 flex items-center justify-center">
          <svg className="w-56 h-56 -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              strokeWidth="10"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`transition-all duration-500 ${
                runtime.phase === 'focus'
                  ? 'stroke-blue-700 dark:stroke-blue-500'
                  : 'stroke-emerald-600 dark:stroke-emerald-400'
              }`}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {runtime.phase === 'focus'
                ? 'Deep Focus'
                : runtime.phase === 'shortBreak'
                ? 'Short Break'
                : 'Long Break'}
            </span>
            <span className="text-4xl font-bold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Session #{runtime.completedFocusCount + 1}
            </span>
          </div>
        </div>

        {/* Subject Linking */}
        <div className="w-full max-w-xs mb-5">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Logging focus minutes to
          </label>
          <select
            value={runtime.selectedSubject}
            onChange={(e) => onChangeSubject(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 text-center"
          >
            {subjectOptions.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timer"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            className="min-h-[48px] px-7 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {runtime.running ? (
              <>
                <Pause className="w-4 h-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start Timer
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSkipPhase}
            aria-label="Skip to next phase"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Customizable Session Settings */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Session Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize your study and break intervals
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            aria-label={settings.soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
            className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            {settings.soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                Sound On
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-400" />
                Muted
              </>
            )}
          </button>
        </div>

        {/* Quick Presets */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Classic 25/5', f: 25, s: 5, l: 15 },
            { label: 'Deep 50/10', f: 50, s: 10, l: 20 },
            { label: 'Sprint 15/3', f: 15, s: 3, l: 10 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setFocusInput(String(preset.f));
                setShortInput(String(preset.s));
                setLongInput(String(preset.l));
                onUpdateSettings({
                  ...settings,
                  focusMinutes: preset.f,
                  shortBreakMinutes: preset.s,
                  longBreakMinutes: preset.l,
                });
              }}
              className="min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Focus (min)
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Short Break (min)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={shortInput}
                onChange={(e) => setShortInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Long Break (min)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={longInput}
                onChange={(e) => setLongInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Long Break After
              </label>
              <input
                type="number"
                min={2}
                max={8}
                value={intervalInput}
                onChange={(e) => setIntervalInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              {settingsMsg}
            </span>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 text-white text-sm font-medium"
            >
              Apply Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
