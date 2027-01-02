import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import {
  AlarmClock,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Edit3,
  FileText,
  Loader2,
  Plus,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

interface VaultDocument {
  id: string;
  documentType: string;
  documentNumber: string;
  expiryDate: string;
  category?: string;
}

type RepeatType = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
type PriorityType = 'LOW' | 'MEDIUM' | 'HIGH';
type ReminderStatus = 'PENDING' | 'OVERDUE' | 'COMPLETED';
type FilterTab = 'All' | 'Pending' | 'Overdue' | 'Completed';

interface ReminderItem {
  id: string;
  userId: string;
  title: string;
  description?: string;
  reminderDateTime: string;
  repeatType: RepeatType;
  priority: PriorityType;
  relatedDocumentId?: string | null;
  status: ReminderStatus;
  snoozedUntil?: string | null;
}

const REPEAT_OPTIONS: { value: RepeatType; label: string }[] = [
  { value: 'NONE', label: 'Does not repeat' },
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY', label: 'Yearly' },
];

const PRIORITY_OPTIONS: PriorityType[] = ['LOW', 'MEDIUM', 'HIGH'];
const FILTER_TABS: FilterTab[] = ['All', 'Pending', 'Overdue', 'Completed'];

const toDateTimeLocalInput = (isoString?: string): string => {
  if (!isoString) return '';
  return isoString.slice(0, 16);
};

const formatDisplayDateTime = (isoString?: string | null): string => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getDefaultFutureDateTime = (): string => {
  const dt = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
};

const RemindersPage: React.FC = () => {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FilterTab>('All');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderDateTime, setReminderDateTime] = useState(getDefaultFutureDateTime);
  const [repeatType, setRepeatType] = useState<RepeatType>('NONE');
  const [priority, setPriority] = useState<PriorityType>('MEDIUM');
  const [relatedDocumentId, setRelatedDocumentId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [snoozeTargetId, setSnoozeTargetId] = useState<string | null>(null);
  const [customSnoozeValue, setCustomSnoozeValue] = useState(getDefaultFutureDateTime);

  const navigate = useNavigate();

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    try {
      const [remindersRes, docsRes] = await Promise.all([
        api.get<ReminderItem[]>('/reminders', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        api.get<VaultDocument[]>('/user/my-documents', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setReminders(remindersRes.data || []);
      setDocuments(docsRes.data || []);
    } catch (error) {
      toast.error('Failed to load reminders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingReminderId(null);
    setTitle('');
    setDescription('');
    setReminderDateTime(getDefaultFutureDateTime());
    setRepeatType('NONE');
    setPriority('MEDIUM');
    setRelatedDocumentId('');
    setIsModalOpen(true);
  };

  const openEditModal = (reminder: ReminderItem) => {
    setEditingReminderId(reminder.id);
    setTitle(reminder.title);
    setDescription(reminder.description || '');
    setReminderDateTime(toDateTimeLocalInput(reminder.reminderDateTime));
    setRepeatType(reminder.repeatType || 'NONE');
    setPriority(reminder.priority || 'MEDIUM');
    setRelatedDocumentId(reminder.relatedDocumentId || '');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingReminderId(null);
  };

  const handleSaveReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    const token = localStorage.getItem('token');
    const payload = {
      title: title.trim(),
      description: description.trim(),
      reminderDateTime,
      repeatType,
      priority,
      relatedDocumentId: relatedDocumentId || null,
    };

    try {
      if (editingReminderId) {
        await api.put(`/reminders/${editingReminderId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Reminder updated!');
      } else {
        await api.post('/reminders', payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Reminder created!');
      }
      closeModal();
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save reminder.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSnooze = async (
    id: string,
    preset: '1h' | '1d' | 'custom',
    customValue?: string
  ) => {
    try {
      const token = localStorage.getItem('token');
      const payload =
        preset === 'custom'
          ? { preset: 'custom', snoozedUntil: customValue }
          : { preset };
      await api.patch(`/reminders/${id}/snooze`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(
        preset === '1h'
          ? 'Snoozed for 1 hour'
          : preset === '1d'
          ? 'Snoozed for 1 day'
          : 'Reminder snoozed'
      );
      setSnoozeTargetId(null);
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to snooze reminder.');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.patch(
        `/reminders/${id}/complete`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data?.nextOccurrence) {
        toast.success('Completed! Next recurring reminder scheduled.');
      } else {
        toast.success('Reminder marked as completed!');
      }
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to complete reminder.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await api.delete(`/reminders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReminders((prev) => prev.filter((item) => item.id !== id));
      toast.success('Reminder deleted!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete reminder.');
    }
  };

  const getLinkedDocumentLabel = (docId?: string | null): string | null => {
    if (!docId) return null;
    const found = documents.find((d) => d.id === docId);
    return found ? found.documentType : 'Linked Document';
  };

  const getPriorityBadgeStyle = (prio: PriorityType) => {
    switch (prio) {
      case 'HIGH':
        return 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300';
      case 'MEDIUM':
        return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300';
      case 'LOW':
        return 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300';
    }
  };

  const getStatusBadgeStyle = (status: ReminderStatus) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300';
      case 'OVERDUE':
        return 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300';
      case 'PENDING':
        return 'bg-blue-100 dark:bg-blue-950/60 text-[#002366] dark:text-blue-300';
    }
  };

  const pendingCount = reminders.filter((r) => r.status === 'PENDING').length;
  const overdueCount = reminders.filter((r) => r.status === 'OVERDUE').length;
  const completedCount = reminders.filter((r) => r.status === 'COMPLETED').length;

  const filteredReminders = reminders.filter((reminder) => {
    if (activeTab === 'All') return true;
    return reminder.status === activeTab.toUpperCase();
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 p-6 font-sans transition-colors">
      <nav className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-3 bg-white dark:bg-[#18181b] p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-[#27272a] mb-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 rounded-xl font-bold text-sm transition-colors border border-slate-200 dark:border-[#27272a]"
          >
            <ArrowLeft size={16} /> Back to Vault
          </button>
          <div className="flex items-center gap-2.5 pl-1">
            <Logo width={32} height={32} />
            <h1 className="text-xl font-black tracking-tight text-[#002366] dark:text-white">
              Custom Reminders
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white rounded-xl font-bold text-sm transition-all shadow-md"
          >
            <Plus size={16} /> New Reminder
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#18181b] p-4 rounded-2xl border border-slate-200 dark:border-[#27272a]">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {reminders.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#18181b] p-4 rounded-2xl border border-slate-200 dark:border-[#27272a]">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Pending
            </p>
            <p className="text-2xl font-black text-[#002366] dark:text-[#60a5fa] mt-1">
              {pendingCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#18181b] p-4 rounded-2xl border border-slate-200 dark:border-[#27272a]">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Overdue
            </p>
            <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">
              {overdueCount}
            </p>
          </div>
          <div className="bg-white dark:bg-[#18181b] p-4 rounded-2xl border border-slate-200 dark:border-[#27272a]">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Completed
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {completedCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab
                  ? 'bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white shadow-md'
                  : 'bg-white dark:bg-[#18181b] text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-[#27272a] hover:bg-slate-50 dark:hover:bg-zinc-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] p-16 flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-[#002366] dark:text-[#60a5fa] mb-3" size={36} />
            <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">
              Loading your reminders...
            </p>
          </div>
        ) : filteredReminders.length === 0 ? (
          <div className="bg-white dark:bg-[#18181b] rounded-3xl border-2 border-dashed border-slate-200 dark:border-[#27272a] p-16 text-center">
            <AlarmClock className="mx-auto text-slate-400 dark:text-zinc-500 mb-3" size={36} />
            <h3 className="text-lg font-black text-slate-800 dark:text-zinc-100">
              No {activeTab === 'All' ? '' : activeTab.toLowerCase()} reminders
            </h3>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1 mb-5">
              Create a personal or document-linked reminder to stay ahead of deadlines.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white rounded-xl font-bold text-sm"
            >
              <Plus size={16} /> Create Reminder
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredReminders.map((reminder) => {
              const linkedDocLabel = getLinkedDocumentLabel(reminder.relatedDocumentId);
              const isCompleted = reminder.status === 'COMPLETED';
              const isSnoozeOpen = snoozeTargetId === reminder.id;

              return (
                <div
                  key={reminder.id}
                  className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${getStatusBadgeStyle(
                            reminder.status
                          )}`}
                        >
                          {reminder.status}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${getPriorityBadgeStyle(
                            reminder.priority
                          )}`}
                        >
                          {reminder.priority} PRIORITY
                        </span>
                        {reminder.repeatType && reminder.repeatType !== 'NONE' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-[#27272a]">
                            <Repeat size={11} /> {reminder.repeatType}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3
                        className={`text-lg font-black ${
                          isCompleted
                            ? 'line-through text-slate-400 dark:text-zinc-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {reminder.title}
                      </h3>
                      {reminder.description && (
                        <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1">
                          {reminder.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock size={14} className="text-[#002366] dark:text-[#60a5fa]" />
                        {formatDisplayDateTime(reminder.reminderDateTime)}
                      </span>
                      {linkedDocLabel && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] text-slate-700 dark:text-zinc-200">
                          <FileText size={13} /> {linkedDocLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-[#27272a] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        {!isCompleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setSnoozeTargetId(isSnoozeOpen ? null : reminder.id);
                                setCustomSnoozeValue(getDefaultFutureDateTime());
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-[#27272a] transition-colors"
                            >
                              <AlarmClock size={14} /> Snooze
                            </button>
                            <button
                              type="button"
                              onClick={() => handleComplete(reminder.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white transition-colors"
                            >
                              <CheckCircle2 size={14} /> Mark Completed
                            </button>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(reminder)}
                          aria-label={`Edit ${reminder.title}`}
                          className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-300 hover:bg-amber-500 hover:text-white transition-colors"
                          title="Edit"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(reminder.id)}
                          aria-label={`Delete ${reminder.title}`}
                          className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-white transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {isSnoozeOpen && (
                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] space-y-2.5">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSnooze(reminder.id, '1h')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-slate-800 dark:text-zinc-100 hover:border-[#002366] dark:hover:border-[#2563eb]"
                          >
                            +1 Hour
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSnooze(reminder.id, '1d')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-slate-800 dark:text-zinc-100 hover:border-[#002366] dark:hover:border-[#2563eb]"
                          >
                            +1 Day
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="datetime-local"
                            value={customSnoozeValue}
                            onChange={(e) => setCustomSnoozeValue(e.target.value)}
                            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] text-slate-800 dark:text-zinc-100 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSnooze(reminder.id, 'custom', customSnoozeValue)}
                            className="px-3 py-1.5 rounded-lg text-xs font-black bg-[#002366] dark:bg-[#2563eb] text-white"
                          >
                            Apply Custom
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="bg-white dark:bg-[#18181b] border border-slate-200 dark:border-[#27272a] w-full max-w-lg rounded-[2rem] shadow-2xl p-7 relative"
            >
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="absolute right-6 top-6 p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-full"
              >
                <X size={22} />
              </button>

              <h2 className="text-2xl font-black text-[#002366] dark:text-white mb-5">
                {editingReminderId ? 'Edit Reminder' : 'New Reminder'}
              </h2>

              <form onSubmit={handleSaveReminder} className="space-y-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Renew Motor Insurance"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-medium text-slate-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Optional notes or portal checklist..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-medium text-slate-900 dark:text-zinc-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                      Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={reminderDateTime}
                      onChange={(e) => setReminderDateTime(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-medium text-slate-900 dark:text-zinc-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                      Repeat Frequency
                    </label>
                    <select
                      value={repeatType}
                      onChange={(e) => setRepeatType(e.target.value as RepeatType)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-bold text-slate-800 dark:text-zinc-100"
                    >
                      {REPEAT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                      Priority
                    </label>
                    <div className="flex gap-2">
                      {PRIORITY_OPTIONS.map((prio) => (
                        <button
                          type="button"
                          key={prio}
                          onClick={() => setPriority(prio)}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-black border transition-all ${
                            priority === prio
                              ? 'bg-[#002366] dark:bg-[#2563eb] text-white border-[#002366] dark:border-[#2563eb]'
                              : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-[#27272a]'
                          }`}
                        >
                          {prio}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                      Attach Vault Document
                    </label>
                    <select
                      value={relatedDocumentId}
                      onChange={(e) => setRelatedDocumentId(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-bold text-slate-800 dark:text-zinc-100"
                    >
                      <option value="">None (Personal Reminder)</option>
                      {documents.map((doc) => (
                        <option key={doc.id} value={doc.id}>
                          {doc.documentType} ({doc.category || 'Personal'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-3.5 rounded-2xl font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white shadow-lg transition-all disabled:opacity-60 mt-2"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingReminderId
                    ? 'Update Reminder'
                    : 'Create Reminder'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RemindersPage;
