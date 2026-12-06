import { BoardMateState } from '../types/boardmate';
import { createEmptyState, createStarterState, formatLocalDate } from '../data/cbsePresets';
import { generateDailyStudyTasks } from './planner';

const STORAGE_KEY = 'boardmate_exam_planner_v1';

export function loadBoardMateState(): BoardMateState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = createStarterState();
      const todayStr = formatLocalDate(new Date());
      starter.studyTasks = generateDailyStudyTasks(starter, todayStr);
      saveBoardMateState(starter);
      return starter;
    }

    const parsed = JSON.parse(raw) as Partial<BoardMateState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      throw new Error('Invalid saved state structure');
    }

    const fallback = createEmptyState();
    const merged: BoardMateState = {
      version: 1,
      profile: { ...fallback.profile, ...parsed.profile },
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      importantDates: Array.isArray(parsed.importantDates) ? parsed.importantDates : [],
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      studyTasks: Array.isArray(parsed.studyTasks) ? parsed.studyTasks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
      pomodoro: { ...fallback.pomodoro, ...(parsed.pomodoro || {}) },
      notifications: {
        ...fallback.notifications,
        ...(parsed.notifications || {}),
        dismissedAlertIds: Array.isArray(parsed.notifications?.dismissedAlertIds)
          ? parsed.notifications.dismissedAlertIds
          : [],
      },
    };

    return merged;
  } catch {
    const starter = createStarterState();
    starter.studyTasks = generateDailyStudyTasks(starter, formatLocalDate(new Date()));
    return starter;
  }
}

export function saveBoardMateState(state: BoardMateState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getSubjectColorClasses(color: string): {
  bar: string;
  dot: string;
  text: string;
  softBg: string;
} {
  switch (color) {
    case 'emerald':
      return {
        bar: 'bg-emerald-600',
        dot: 'bg-emerald-600',
        text: 'text-emerald-700 dark:text-emerald-400',
        softBg: 'bg-emerald-50 dark:bg-emerald-950/40',
      };
    case 'amber':
      return {
        bar: 'bg-amber-600',
        dot: 'bg-amber-600',
        text: 'text-amber-700 dark:text-amber-400',
        softBg: 'bg-amber-50 dark:bg-amber-950/40',
      };
    case 'rose':
      return {
        bar: 'bg-rose-600',
        dot: 'bg-rose-600',
        text: 'text-rose-700 dark:text-rose-400',
        softBg: 'bg-rose-50 dark:bg-rose-950/40',
      };
    case 'indigo':
      return {
        bar: 'bg-indigo-600',
        dot: 'bg-indigo-600',
        text: 'text-indigo-700 dark:text-indigo-400',
        softBg: 'bg-indigo-50 dark:bg-indigo-950/40',
      };
    case 'teal':
      return {
        bar: 'bg-teal-600',
        dot: 'bg-teal-600',
        text: 'text-teal-700 dark:text-teal-400',
        softBg: 'bg-teal-50 dark:bg-teal-950/40',
      };
    default:
      return {
        bar: 'bg-blue-700',
        dot: 'bg-blue-700',
        text: 'text-blue-700 dark:text-blue-400',
        softBg: 'bg-blue-50 dark:bg-blue-950/40',
      };
  }
}
