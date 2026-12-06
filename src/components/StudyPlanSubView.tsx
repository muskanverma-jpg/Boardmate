import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Edit3,
  ListChecks,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { StudyTask, Subject } from '../types/boardmate';
import { formatLocalDate, uid } from '../data/cbsePresets';
import { formatReadableDate } from '../utils/planner';
import { EmptyState } from './EmptyState';
import { ModalSheet } from './ModalSheet';

interface StudyPlanSubViewProps {
  tasks: StudyTask[];
  subjects: Subject[];
  dailyGoalHours: number;
  now: Date;
  onRegeneratePlan: (dateStr: string) => void;
  onSaveTask: (task: StudyTask) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (task: StudyTask) => void;
}

export function StudyPlanSubView({
  tasks,
  subjects,
  dailyGoalHours,
  now,
  onRegeneratePlan,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
}: StudyPlanSubViewProps) {
  const [selectedDate, setSelectedDate] = useState(formatLocalDate(now));
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState(subjects[0]?.name || 'General');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [priority, setPriority] = useState<StudyTask['priority']>('medium');
  const [formError, setFormError] = useState('');

  const availableSubjects = Array.from(
    new Set([...subjects.map((s) => s.name), 'General'])
  );

  const dayTasks = tasks.filter((t) => t.date === selectedDate);
  const filteredTasks = dayTasks.filter((t) => {
    if (statusFilter === 'pending') return !t.completed;
    if (statusFilter === 'completed') return t.completed;
    return true;
  });

  const totalPlannedMins = dayTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
  const completedMins = dayTasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + t.durationMinutes, 0);
  const completedCount = dayTasks.filter((t) => t.completed).length;
  const completionPct =
    dayTasks.length === 0 ? 0 : Math.round((completedCount / dayTasks.length) * 100);

  function openAdd() {
    setEditingTask(null);
    setTitle('');
    setSubjectName(subjects[0]?.name || 'General');
    setDurationMinutes('45');
    setPriority('medium');
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(task: StudyTask) {
    setEditingTask(task);
    setTitle(task.title);
    setSubjectName(task.subjectName);
    setDurationMinutes(String(task.durationMinutes));
    setPriority(task.priority);
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a study task description.');
      return;
    }
    const mins = Number(durationMinutes);
    if (!Number.isFinite(mins) || mins < 5 || mins > 360) {
      setFormError('Duration must be between 5 and 360 minutes.');
      return;
    }

    onSaveTask({
      id: editingTask ? editingTask.id : uid('task'),
      date: editingTask ? editingTask.date : selectedDate,
      title: title.trim(),
      subjectName: subjectName.trim() || 'General',
      chapterId: editingTask?.chapterId,
      durationMinutes: mins,
      priority,
      completed: editingTask ? editingTask.completed : false,
      source: editingTask ? editingTask.source : 'custom',
      completedAt: editingTask?.completedAt,
    });
    setModalOpen(false);
  }

  return (
    <div className="space-y-4">
      {/* Daily Progress Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatReadableDate(selectedDate)} · Daily Goal {dailyGoalHours}h
            </p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-2xl font-bold font-mono-nums text-slate-900 dark:text-slate-100">
                {completedCount}/{dayTasks.length} tasks
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400 font-mono-nums">
                ({completedMins} / {totalPlannedMins} min)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Select study plan date"
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => onRegeneratePlan(selectedDate)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              Auto-Generate
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </div>
        </div>

        <div className="mt-4 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {(
            [
              { id: 'all', label: `All (${dayTasks.length})` },
              { id: 'pending', label: 'Pending' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="w-6 h-6" />}
          title={dayTasks.length === 0 ? 'No study tasks for this date' : `No ${statusFilter} tasks`}
          description="Generate a smart schedule based on your upcoming board exams and pending chapters, or add a custom study task."
          actionLabel={dayTasks.length === 0 ? 'Auto-Generate Study Plan' : 'Show All Tasks'}
          onAction={
            dayTasks.length === 0
              ? () => onRegeneratePlan(selectedDate)
              : () => setStatusFilter('all')
          }
          secondaryLabel={dayTasks.length === 0 ? 'Add Custom Task' : undefined}
          onSecondaryAction={dayTasks.length === 0 ? openAdd : undefined}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
          {filteredTasks.map((task) => (
            <div key={task.id} className="p-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                className="flex items-start gap-3 text-left min-w-0 flex-1 min-h-[44px] py-1"
              >
                <span className="mt-0.5 shrink-0 text-slate-400">
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span>{task.subjectName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-nums">{task.durationMinutes} min</span>
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        task.priority === 'high'
                          ? 'text-rose-600 dark:text-rose-400 font-medium'
                          : task.priority === 'medium'
                          ? 'text-amber-700 dark:text-amber-400'
                          : ''
                      }
                    >
                      {task.priority} priority
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{task.source === 'auto' ? 'Smart plan' : 'Custom'}</span>
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(task)}
                  aria-label={`Edit ${task.title}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task)}
                  aria-label={`Delete ${task.title}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalSheet
        open={modalOpen}
        title={editingTask ? 'Edit Study Task' : 'Add Study Task'}
        subtitle={`Scheduled for ${formatReadableDate(editingTask ? editingTask.date : selectedDate)}`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Practice 15 numericals on Electrochemistry"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Subject
              </label>
              <select
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                {availableSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Duration (min)
              </label>
              <input
                type="number"
                min={5}
                max={360}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as StudyTask['priority'])}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
            >
              {editingTask ? 'Save Task' : 'Add Task'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
