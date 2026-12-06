import {
  BoardMateState,
  Exam,
  SmartAlert,
  StudyTask,
  Subject,
} from '../types/boardmate';
import { addDays, formatLocalDate, uid } from '../data/cbsePresets';

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function getExamDateTime(exam: Pick<Exam, 'date' | 'time'>): Date {
  const safeTime = exam.time && /^\d{2}:\d{2}$/.test(exam.time) ? exam.time : '09:00';
  return new Date(`${exam.date}T${safeTime}:00`);
}

export function getCountdown(targetDate: Date, now: Date): CountdownParts {
  const diff = targetDate.getTime() - now.getTime();
  if (diff <= 0) {
    return { totalMs: diff, days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { totalMs: diff, days, hours, minutes, seconds, isPast: false };
}

export function getDaysDifference(dateStr: string, fromDate = new Date()): number {
  const startOfToday = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  return Math.round((target.getTime() - startOfToday.getTime()) / 86400000);
}

export function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTime12h(timeStr?: string): string {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getSubjectProgress(subject: Subject): {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  percent: number;
} {
  const total = subject.chapters.length;
  if (total === 0) {
    return { total: 0, completed: 0, pending: 0, overdue: 0, percent: 0 };
  }
  const completed = subject.chapters.filter((c) => c.completed).length;
  const pending = total - completed;
  const overdue = subject.chapters.filter(
    (c) => !c.completed && c.targetDate && getDaysDifference(c.targetDate) < 0
  ).length;
  const percent = Math.round((completed / total) * 100);
  return { total, completed, pending, overdue, percent };
}

export function getOverallProgress(subjects: Subject[]): {
  totalChapters: number;
  completedChapters: number;
  pendingChapters: number;
  overdueChapters: number;
  percent: number;
} {
  let totalChapters = 0;
  let completedChapters = 0;
  let overdueChapters = 0;

  for (const sub of subjects) {
    const p = getSubjectProgress(sub);
    totalChapters += p.total;
    completedChapters += p.completed;
    overdueChapters += p.overdue;
  }

  const pendingChapters = totalChapters - completedChapters;
  const percent = totalChapters === 0 ? 0 : Math.round((completedChapters / totalChapters) * 100);
  return { totalChapters, completedChapters, pendingChapters, overdueChapters, percent };
}

export function calculateStudyStreak(state: BoardMateState, now = new Date()): number {
  const activeDates = new Set<string>();
  for (const log of state.studyLogs) {
    if (log.minutes > 0) activeDates.add(log.date);
  }
  for (const task of state.studyTasks) {
    if (task.completed) activeDates.add(task.date);
  }

  let streak = 0;
  let cursor = new Date(now);
  const todayStr = formatLocalDate(cursor);

  // If user hasn't logged today yet, check starting from yesterday so yesterday's streak isn't lost prematurely
  if (!activeDates.has(todayStr)) {
    cursor = addDays(cursor, -1);
  }

  while (activeDates.has(formatLocalDate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateReadinessScore(state: BoardMateState, now = new Date()): {
  score: number;
  syllabusFactor: number;
  consistencyFactor: number;
  deadlineFactor: number;
} {
  const { totalChapters, percent, overdueChapters } = getOverallProgress(state.subjects);
  const todayStr = formatLocalDate(now);
  const todayTasks = state.studyTasks.filter((t) => t.date === todayStr);
  const completedToday = todayTasks.filter((t) => t.completed).length;

  const syllabusFactor = totalChapters === 0 ? 0 : percent;
  const streak = calculateStudyStreak(state, now);
  const consistencyFactor = Math.min(100, streak * 14 + (completedToday > 0 ? 15 : 0));
  const deadlinePenalty = Math.min(40, overdueChapters * 12);
  const deadlineFactor = totalChapters === 0 ? 0 : Math.max(0, 100 - deadlinePenalty);

  if (totalChapters === 0 && state.exams.length === 0) {
    return { score: 0, syllabusFactor: 0, consistencyFactor: 0, deadlineFactor: 0 };
  }

  const score = Math.round(
    syllabusFactor * 0.55 + consistencyFactor * 0.25 + deadlineFactor * 0.2
  );
  return { score: Math.min(100, Math.max(0, score)), syllabusFactor, consistencyFactor, deadlineFactor };
}

/**
 * Generates Smart Alerts for closely scheduled exams, overdue chapters,
 * approaching deadlines, and upcoming important dates.
 */
export function generateSmartAlerts(state: BoardMateState, now = new Date()): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const upcomingExams = [...state.exams]
    .filter((e) => getExamDateTime(e).getTime() > now.getTime())
    .sort((a, b) => getExamDateTime(a).getTime() - getExamDateTime(b).getTime());

  // 1. Closely scheduled exams (<= 2 days gap)
  for (let i = 0; i < upcomingExams.length - 1; i++) {
    const first = upcomingExams[i];
    const second = upcomingExams[i + 1];
    const gapDays = Math.round(
      (new Date(`${second.date}T00:00:00`).getTime() -
        new Date(`${first.date}T00:00:00`).getTime()) /
        86400000
    );
    if (gapDays >= 0 && gapDays <= 2) {
      alerts.push({
        id: `close_${first.id}_${second.id}`,
        severity: gapDays <= 1 ? 'urgent' : 'warning',
        type: 'close_exams',
        title: `Back-to-back exams: ${first.subject} & ${second.subject}`,
        description:
          gapDays === 0
            ? `Both exams are scheduled on ${formatShortDate(first.date)}. Front-load revision now.`
            : `Only ${gapDays} day${gapDays === 1 ? '' : 's'} between ${first.subject} (${formatShortDate(first.date)}) and ${second.subject} (${formatShortDate(second.date)}).`,
        actionTab: 'exams',
        actionSubTab: 'exams',
        date: first.date,
      });
    }
  }

  // 2. Exams within 7 days
  for (const exam of upcomingExams) {
    const daysAway = getDaysDifference(exam.date, now);
    if (daysAway >= 0 && daysAway <= 7) {
      alerts.push({
        id: `exam_soon_${exam.id}`,
        severity: daysAway <= 2 ? 'urgent' : 'warning',
        type: 'exam_soon',
        title: `${exam.subject} exam in ${daysAway === 0 ? 'today' : `${daysAway} day${daysAway === 1 ? '' : 's'}`}`,
        description: `Scheduled on ${formatReadableDate(exam.date)} at ${formatTime12h(exam.time)}. Prioritize past papers & formula review.`,
        actionTab: 'exams',
        actionSubTab: 'exams',
        date: exam.date,
      });
    }
  }

  // 3. Overdue & approaching chapters
  const overdueItems: Array<{ subject: string; title: string; targetDate: string; daysLate: number }> = [];
  const approachingItems: Array<{ subject: string; title: string; targetDate: string; daysLeft: number }> = [];

  for (const sub of state.subjects) {
    for (const ch of sub.chapters) {
      if (ch.completed || !ch.targetDate) continue;
      const diff = getDaysDifference(ch.targetDate, now);
      if (diff < 0) {
        overdueItems.push({
          subject: sub.name,
          title: ch.title,
          targetDate: ch.targetDate,
          daysLate: Math.abs(diff),
        });
      } else if (diff <= 3) {
        approachingItems.push({
          subject: sub.name,
          title: ch.title,
          targetDate: ch.targetDate,
          daysLeft: diff,
        });
      }
    }
  }

  if (overdueItems.length > 0) {
    const first = overdueItems[0];
    alerts.push({
      id: `overdue_chapters_${overdueItems.length}_${first.targetDate}`,
      severity: 'urgent',
      type: 'overdue_chapter',
      title: `${overdueItems.length} overdue syllabus chapter${overdueItems.length === 1 ? '' : 's'}`,
      description: `${first.subject}: "${first.title}" was due ${first.daysLate} day${first.daysLate === 1 ? '' : 's'} ago. Reschedule or tackle it in today's study plan.`,
      actionTab: 'exams',
      actionSubTab: 'syllabus',
      date: first.targetDate,
    });
  }

  if (approachingItems.length > 0) {
    const first = approachingItems[0];
    alerts.push({
      id: `approaching_chapters_${approachingItems.length}_${first.targetDate}`,
      severity: 'warning',
      type: 'approaching_deadline',
      title: `${approachingItems.length} chapter deadline${approachingItems.length === 1 ? '' : 's'} within 3 days`,
      description: `${first.subject}: "${first.title}" target is ${first.daysLeft === 0 ? 'today' : `in ${first.daysLeft} day${first.daysLeft === 1 ? '' : 's'}`}.`,
      actionTab: 'exams',
      actionSubTab: 'syllabus',
      date: first.targetDate,
    });
  }

  // 4. Upcoming important dates within 7 days
  for (const item of state.importantDates) {
    if (item.completed) continue;
    const diff = getDaysDifference(item.date, now);
    if (diff >= 0 && diff <= 7) {
      alerts.push({
        id: `imp_date_${item.id}`,
        severity: diff <= 2 ? 'warning' : 'info',
        type: 'important_date',
        title: `${item.title} ${diff === 0 ? 'is today' : `in ${diff} day${diff === 1 ? '' : 's'}`}`,
        description: `${formatReadableDate(item.date)}${item.notes ? ` · ${item.notes}` : ''}`,
        actionTab: 'exams',
        actionSubTab: 'dates',
        date: item.date,
      });
    }
  }

  return alerts.filter((a) => !state.notifications.dismissedAlertIds.includes(a.id));
}

/**
 * Generates a balanced daily study plan for today based on:
 * - Overdue and upcoming chapter target dates
 * - Proximity of each subject's board exam
 * - Student's daily study hour target
 */
export function generateDailyStudyTasks(
  state: BoardMateState,
  targetDateStr = formatLocalDate(new Date())
): StudyTask[] {
  const now = new Date(`${targetDateStr}T09:00:00`);
  const goalMinutes = Math.max(60, Math.round(state.profile.dailyStudyHoursGoal * 60));

  // Map subject name -> days until exam
  const examDaysMap = new Map<string, number>();
  for (const exam of state.exams) {
    const days = getDaysDifference(exam.date, now);
    if (days >= 0) {
      const existing = examDaysMap.get(exam.subject.toLowerCase());
      if (existing === undefined || days < existing) {
        examDaysMap.set(exam.subject.toLowerCase(), days);
      }
    }
  }

  interface CandidateChapter {
    subjectName: string;
    chapterId: string;
    chapterTitle: string;
    urgencyScore: number;
    priority: 'high' | 'medium' | 'low';
  }

  const candidates: CandidateChapter[] = [];

  for (const sub of state.subjects) {
    const daysToExam = examDaysMap.get(sub.name.toLowerCase()) ?? 90;
    for (const ch of sub.chapters) {
      if (ch.completed) continue;
      const daysToDeadline = ch.targetDate ? getDaysDifference(ch.targetDate, now) : 30;

      let urgency = 0;
      if (daysToDeadline < 0) urgency += 120 + Math.abs(daysToDeadline) * 8;
      else if (daysToDeadline <= 3) urgency += 80 - daysToDeadline * 10;
      else urgency += Math.max(0, 40 - daysToDeadline);

      urgency += Math.max(0, 60 - Math.min(60, daysToExam));
      if (ch.priority === 'high') urgency += 25;
      else if (ch.priority === 'medium') urgency += 10;

      const derivedPriority: 'high' | 'medium' | 'low' =
        daysToDeadline <= 2 || daysToExam <= 10 || ch.priority === 'high'
          ? 'high'
          : daysToDeadline <= 7 || ch.priority === 'medium'
          ? 'medium'
          : 'low';

      candidates.push({
        subjectName: sub.name,
        chapterId: ch.id,
        chapterTitle: ch.title,
        urgencyScore: urgency,
        priority: derivedPriority,
      });
    }
  }

  candidates.sort((a, b) => b.urgencyScore - a.urgencyScore);

  const generated: StudyTask[] = [];
  let allocated = 0;
  const usedSubjects = new Map<string, number>();

  // Pick top diverse candidates up to daily goal
  for (const cand of candidates) {
    if (allocated >= goalMinutes || generated.length >= 6) break;
    const subCount = usedSubjects.get(cand.subjectName) ?? 0;
    if (subCount >= 2 && candidates.length > 4) continue;

    const blockMinutes = cand.priority === 'high' ? 60 : 45;
    generated.push({
      id: uid('task'),
      date: targetDateStr,
      title: `Study ${cand.chapterTitle}`,
      subjectName: cand.subjectName,
      chapterId: cand.chapterId,
      durationMinutes: blockMinutes,
      priority: cand.priority,
      completed: false,
      source: 'auto',
    });
    allocated += blockMinutes;
    usedSubjects.set(cand.subjectName, subCount + 1);
  }

  // Add a revision / practice paper block if exams exist and time remains
  const nearestExam = [...state.exams]
    .filter((e) => getDaysDifference(e.date, now) >= 0)
    .sort((a, b) => getDaysDifference(a.date, now) - getDaysDifference(b.date, now))[0];

  if (nearestExam && allocated < goalMinutes) {
    generated.push({
      id: uid('task'),
      date: targetDateStr,
      title: `Solve sample paper & key formulas (${nearestExam.subject})`,
      subjectName: nearestExam.subject,
      durationMinutes: Math.min(60, Math.max(30, goalMinutes - allocated)),
      priority: getDaysDifference(nearestExam.date, now) <= 14 ? 'high' : 'medium',
      completed: false,
      source: 'auto',
    });
  }

  return generated;
}
