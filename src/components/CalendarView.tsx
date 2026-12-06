import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
} from 'lucide-react';
import { BoardMateState } from '../types/boardmate';
import { formatLocalDate } from '../data/cbsePresets';
import { formatReadableDate, formatTime12h, getExamDateTime } from '../utils/planner';
import {
  buildGoogleCalendarUrl,
  CalendarExportEvent,
  collectAllCalendarEvents,
  downloadIcsFile,
} from '../utils/calendarExport';
import { EmptyState } from './EmptyState';

interface CalendarViewProps {
  state: BoardMateState;
  now: Date;
  onExportToast: (message: string) => void;
}

interface DayCalendarItem {
  id: string;
  kind: 'exam' | 'date' | 'study' | 'chapter';
  title: string;
  subtitle: string;
  time?: string;
  durationMinutes?: number;
  location?: string;
  exportEvent: CalendarExportEvent;
}

export function CalendarView({ state, now, onExportToast }: CalendarViewProps) {
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(now));
  const [kindFilter, setKindFilter] = useState<'all' | 'exam' | 'date' | 'study'>('all');

  const todayStr = formatLocalDate(now);

  // Index all events by YYYY-MM-DD
  const eventsByDate = useMemo(() => {
    const map = new Map<string, DayCalendarItem[]>();
    const pushItem = (dateStr: string, item: DayCalendarItem) => {
      if (!dateStr) return;
      const list = map.get(dateStr) || [];
      list.push(item);
      map.set(dateStr, list);
    };

    for (const exam of state.exams) {
      pushItem(exam.date, {
        id: `cal_exam_${exam.id}`,
        kind: 'exam',
        title: `${exam.subject} Board Exam`,
        subtitle: `${formatTime12h(exam.time)} · ${exam.durationMinutes} min${
          exam.code ? ` · Code ${exam.code}` : ''
        }`,
        time: exam.time,
        durationMinutes: exam.durationMinutes,
        location: exam.venue,
        exportEvent: {
          title: `Board Exam: ${exam.subject}${exam.code ? ` (${exam.code})` : ''}`,
          date: exam.date,
          time: exam.time,
          durationMinutes: exam.durationMinutes,
          description: exam.notes || 'Board Exam scheduled in BoardMate',
          location: exam.venue,
        },
      });
    }

    for (const d of state.importantDates) {
      pushItem(d.date, {
        id: `cal_date_${d.id}`,
        kind: 'date',
        title: d.title,
        subtitle: `${d.category.replace('_', ' ')}${d.time ? ` · ${formatTime12h(d.time)}` : ''}`,
        time: d.time,
        durationMinutes: 60,
        exportEvent: {
          title: d.title,
          date: d.date,
          time: d.time || '09:00',
          durationMinutes: 60,
          description: d.notes || `BoardMate milestone (${d.category.replace('_', ' ')})`,
        },
      });
    }

    for (const task of state.studyTasks) {
      pushItem(task.date, {
        id: `cal_task_${task.id}`,
        kind: 'study',
        title: task.title,
        subtitle: `${task.subjectName} · ${task.durationMinutes} min · ${
          task.completed ? 'Completed' : 'Planned'
        }`,
        time: '17:00',
        durationMinutes: task.durationMinutes,
        exportEvent: {
          title: `Study: ${task.title} (${task.subjectName})`,
          date: task.date,
          time: '17:00',
          durationMinutes: task.durationMinutes,
          description: `BoardMate daily study task (${task.priority} priority)`,
        },
      });
    }

    for (const sub of state.subjects) {
      for (const ch of sub.chapters) {
        if (!ch.targetDate) continue;
        pushItem(ch.targetDate, {
          id: `cal_chap_${ch.id}`,
          kind: 'chapter',
          title: `Target: ${ch.title}`,
          subtitle: `${sub.name} · ${ch.completed ? 'Completed' : 'Chapter deadline'}`,
          time: '18:00',
          durationMinutes: 60,
          exportEvent: {
            title: `Syllabus Deadline: ${ch.title} (${sub.name})`,
            date: ch.targetDate,
            time: '18:00',
            durationMinutes: 60,
            description: `Target chapter completion date in BoardMate`,
          },
        });
      }
    }

    return map;
  }, [state.exams, state.importantDates, state.studyTasks, state.subjects]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarCells: Array<{ dateStr: string; day: number } | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(viewYear, viewMonth, day);
    calendarCells.push({ dateStr: formatLocalDate(dt), day });
  }

  const nextUpcomingExam = [...state.exams]
    .filter((e) => getExamDateTime(e).getTime() > now.getTime())
    .sort((a, b) => getExamDateTime(a).getTime() - getExamDateTime(b).getTime())[0];

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function jumpToDate(dateStr: string) {
    const [y, m] = dateStr.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
      setSelectedDate(dateStr);
    }
  }

  const rawSelectedItems = eventsByDate.get(selectedDate) || [];
  const selectedItems = rawSelectedItems.filter((item) => {
    if (kindFilter === 'all') return true;
    if (kindFilter === 'study') return item.kind === 'study' || item.kind === 'chapter';
    return item.kind === kindFilter;
  });

  const allExportEvents = collectAllCalendarEvents(state);

  return (
    <div className="space-y-5">
      {/* Header & Export Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Exam &amp; Study Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            View exams, practicals, deadlines, and export directly to Google Calendar or .ics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {nextUpcomingExam && (
            <button
              type="button"
              onClick={() => jumpToDate(nextUpcomingExam.date)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Jump to First Exam
            </button>
          )}
          <button
            type="button"
            disabled={allExportEvents.length === 0}
            onClick={() => {
              downloadIcsFile(allExportEvents, 'boardmate-exam-schedule.ics');
              onExportToast(`Exported ${allExportEvents.length} events to .ics file.`);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export All (.ics)
          </button>
        </div>
      </div>

      {/* Main Split: Monthly Grid + Selected Day Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          {/* Month Controls */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => jumpToDate(todayStr)}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Today
              </button>
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 pt-4 pb-2 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div
                key={d}
                className="text-xs font-medium text-slate-400 dark:text-slate-500 py-1"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`blank_${idx}`} className="min-h-[52px] sm:min-h-[64px]" />;
              }

              const dayItems = eventsByDate.get(cell.dateStr) || [];
              const hasExam = dayItems.some((i) => i.kind === 'exam');
              const hasDate = dayItems.some((i) => i.kind === 'date');
              const hasStudy = dayItems.some((i) => i.kind === 'study' || i.kind === 'chapter');
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`min-h-[52px] sm:min-h-[64px] rounded-xl p-1.5 flex flex-col items-center justify-between border transition-colors ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/80 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                      : isToday
                      ? 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm font-mono-nums ${
                      isSelected || isToday ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="flex items-center gap-1 h-2">
                    {hasExam && <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />}
                    {hasDate && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                    {hasStudy && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              Board Exam
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Important Date
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              Study / Target Deadline
            </span>
          </div>
        </section>

        {/* Selected Day Agenda */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Selected Date</p>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {formatReadableDate(selectedDate)}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'exam', label: 'Exams' },
                  { id: 'date', label: 'Dates' },
                  { id: 'study', label: 'Study' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setKindFilter(f.id)}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                    kindFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {selectedItems.length === 0 ? (
            <EmptyState
              icon={<CalendarIcon className="w-5 h-5" />}
              title="No events on this day"
              description="Select another highlighted date on the calendar or jump to your first board exam."
            />
          ) : (
            <ul className="space-y-3">
              {selectedItems.map((item) => {
                const googleUrl = buildGoogleCalendarUrl(item.exportEvent);
                const kindLabel =
                  item.kind === 'exam'
                    ? 'Board Exam'
                    : item.kind === 'date'
                    ? 'Important Date'
                    : item.kind === 'chapter'
                    ? 'Syllabus Target'
                    : 'Study Task';

                const kindColor =
                  item.kind === 'exam'
                    ? 'text-rose-600 dark:text-rose-400'
                    : item.kind === 'date'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-blue-700 dark:text-blue-400';

                return (
                  <li
                    key={item.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5"
                  >
                    <div>
                      <p className={`text-xs font-semibold ${kindColor}`}>{kindLabel}</p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={googleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        Google Calendar
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          downloadIcsFile(
                            [item.exportEvent],
                            `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
                          );
                          onExportToast(`Downloaded .ics for "${item.title}".`);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        .ics
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
