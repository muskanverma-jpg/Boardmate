import { BoardMateState } from '../types/boardmate';

export interface CalendarExportEvent {
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  durationMinutes?: number;
  description?: string;
  location?: string;
}

function toUtcCompactString(dateStr: string, timeStr = '09:00', addMinutes = 0): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 9, mm || 0, 0);
  if (addMinutes > 0) {
    dt.setMinutes(dt.getMinutes() + addMinutes);
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(
    dt.getUTCHours()
  )}${pad(dt.getUTCMinutes())}00Z`;
}

export function buildGoogleCalendarUrl(event: CalendarExportEvent): string {
  const start = toUtcCompactString(event.date, event.time || '09:00', 0);
  const end = toUtcCompactString(event.date, event.time || '09:00', event.durationMinutes || 60);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    details: event.description || 'Scheduled via BoardMate – Smart Exam Planner',
    location: event.location || '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function buildIcsContent(events: CalendarExportEvent[]): string {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BoardMate//Smart Exam Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  events.forEach((ev, index) => {
    const start = toUtcCompactString(ev.date, ev.time || '09:00', 0);
    const end = toUtcCompactString(ev.date, ev.time || '09:00', ev.durationMinutes || 60);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:boardmate-${ev.date}-${index}-${Date.now()}@boardmate.app`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART:${start}`);
    lines.push(`DTEND:${end}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
    }
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    }
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(events: CalendarExportEvent[], filename = 'boardmate-schedule.ics'): void {
  const content = buildIcsContent(events);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function collectAllCalendarEvents(state: BoardMateState): CalendarExportEvent[] {
  const events: CalendarExportEvent[] = [];

  for (const exam of state.exams) {
    events.push({
      title: `Board Exam: ${exam.subject}${exam.code ? ` (${exam.code})` : ''}`,
      date: exam.date,
      time: exam.time,
      durationMinutes: exam.durationMinutes || 180,
      description: exam.notes || 'Board Exam scheduled in BoardMate',
      location: exam.venue || '',
    });
  }

  for (const item of state.importantDates) {
    events.push({
      title: item.title,
      date: item.date,
      time: item.time || '09:00',
      durationMinutes: 60,
      description: `Category: ${item.category.replace('_', ' ')}${item.notes ? ` - ${item.notes}` : ''}`,
    });
  }

  for (const task of state.studyTasks) {
    events.push({
      title: `Study: ${task.title} (${task.subjectName})`,
      date: task.date,
      time: '17:00',
      durationMinutes: task.durationMinutes || 45,
      description: `Priority: ${task.priority}`,
    });
  }

  return events;
}
