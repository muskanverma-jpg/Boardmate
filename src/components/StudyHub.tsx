import {
  BoardMateState,
  PomodoroSettings,
  StudySessionLog,
  StudySubTab,
  StudyTask,
} from '../types/boardmate';
import { calculateStudyStreak } from '../utils/planner';
import { StudyPlanSubView } from './StudyPlanSubView';
import {
  PomodoroPhase,
  PomodoroRuntimeState,
  PomodoroSubView,
} from './PomodoroSubView';
import { AnalyticsSubView } from './AnalyticsSubView';

interface StudyHubProps {
  state: BoardMateState;
  now: Date;
  activeSubTab: StudySubTab;
  onSubTabChange: (tab: StudySubTab) => void;
  onRegeneratePlan: (dateStr: string) => void;
  onSaveTask: (task: StudyTask) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (task: StudyTask) => void;
  pomodoroRuntime: PomodoroRuntimeState;
  onPomodoroToggleRun: () => void;
  onPomodoroReset: () => void;
  onPomodoroSkipPhase: () => void;
  onPomodoroSwitchPhase: (phase: PomodoroPhase) => void;
  onPomodoroChangeSubject: (subjectName: string) => void;
  onPomodoroUpdateSettings: (next: PomodoroSettings) => void;
  onAddManualLog: (log: StudySessionLog) => void;
}

export function StudyHub({
  state,
  now,
  activeSubTab,
  onSubTabChange,
  onRegeneratePlan,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
  pomodoroRuntime,
  onPomodoroToggleRun,
  onPomodoroReset,
  onPomodoroSkipPhase,
  onPomodoroSwitchPhase,
  onPomodoroChangeSubject,
  onPomodoroUpdateSettings,
  onAddManualLog,
}: StudyHubProps) {
  const streak = calculateStudyStreak(state, now);

  const tabs: Array<{ id: StudySubTab; label: string }> = [
    { id: 'plan', label: "Today's Plan" },
    { id: 'pomodoro', label: 'Pomodoro Timer' },
    { id: 'analytics', label: 'Study Analytics' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Study Planner &amp; Focus
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Adaptive daily schedules, Pomodoro focus sessions, and study analytics.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubTabChange(t.id)}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeSubTab === 'plan' && (
        <StudyPlanSubView
          tasks={state.studyTasks}
          subjects={state.subjects}
          dailyGoalHours={state.profile.dailyStudyHoursGoal}
          now={now}
          onRegeneratePlan={onRegeneratePlan}
          onSaveTask={onSaveTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
        />
      )}

      {activeSubTab === 'pomodoro' && (
        <PomodoroSubView
          settings={state.pomodoro}
          runtime={pomodoroRuntime}
          subjects={state.subjects}
          onToggleRun={onPomodoroToggleRun}
          onReset={onPomodoroReset}
          onSkipPhase={onPomodoroSkipPhase}
          onSwitchPhase={onPomodoroSwitchPhase}
          onChangeSubject={onPomodoroChangeSubject}
          onUpdateSettings={onPomodoroUpdateSettings}
        />
      )}

      {activeSubTab === 'analytics' && (
        <AnalyticsSubView
          studyLogs={state.studyLogs}
          studyTasks={state.studyTasks}
          subjects={state.subjects}
          dailyGoalHours={state.profile.dailyStudyHoursGoal}
          streak={streak}
          now={now}
          onAddManualLog={onAddManualLog}
        />
      )}
    </div>
  );
}
