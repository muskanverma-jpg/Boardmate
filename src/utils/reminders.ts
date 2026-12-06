import { BoardMateState } from '../types/boardmate';
import { formatLocalDate } from '../data/cbsePresets';
import { formatReadableDate, formatTime12h, getDaysDifference } from './planner';

export interface ActiveReminder {
  id: string;
  title: string;
  message: string;
  category: 'exam' | 'date' | 'study';
  dueLabel: string;
}

export function playChimeSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.48);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export function supportsBrowserNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserPermissionStatus(): NotificationPermission | 'unsupported' {
  if (!supportsBrowserNotifications()) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!supportsBrowserNotifications()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (!supportsBrowserNotifications() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, {
      body,
      tag: `boardmate-${title}`,
    });
    return true;
  } catch {
    return false;
  }
}

export function computeDueReminders(state: BoardMateState, now = new Date()): ActiveReminder[] {
  const reminders: ActiveReminder[] = [];

  if (state.notifications.examReminders) {
    for (const exam of state.exams) {
      if (!exam.reminderEnabled) continue;
      const days = getDaysDifference(exam.date, now);
      if (days >= 0 && days <= state.notifications.examLeadDays) {
        reminders.push({
          id: `rem_exam_${exam.id}`,
          title: `${exam.subject} Board Exam`,
          message: `${formatReadableDate(exam.date)} at ${formatTime12h(exam.time)}`,
          category: 'exam',
          dueLabel: days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`,
        });
      }
    }
  }

  if (state.notifications.importantDateReminders) {
    for (const item of state.importantDates) {
      if (!item.reminderEnabled || item.completed) continue;
      const days = getDaysDifference(item.date, now);
      if (days >= 0 && days <= state.notifications.importantDateLeadDays) {
        reminders.push({
          id: `rem_date_${item.id}`,
          title: item.title,
          message: `${formatReadableDate(item.date)}${item.time ? ` · ${formatTime12h(item.time)}` : ''}`,
          category: 'date',
          dueLabel: days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`,
        });
      }
    }
  }

  if (state.notifications.dailyStudyReminder) {
    const todayStr = formatLocalDate(now);
    const pendingToday = state.studyTasks.filter((t) => t.date === todayStr && !t.completed).length;
    if (pendingToday > 0) {
      const [hh, mm] = state.notifications.dailyStudyReminderTime.split(':').map(Number);
      const reminderMins = (hh || 18) * 60 + (mm || 0);
      const nowMins = now.getHours() * 60 + now.getMinutes();
      reminders.push({
        id: `rem_study_${todayStr}`,
        title: 'Daily Study Plan Reminder',
        message: `${pendingToday} study task${pendingToday === 1 ? '' : 's'} remaining for today.`,
        category: 'study',
        dueLabel:
          nowMins >= reminderMins
            ? 'Due now'
            : `Scheduled ${formatTime12h(state.notifications.dailyStudyReminderTime)}`,
      });
    }
  }

  return reminders;
}
