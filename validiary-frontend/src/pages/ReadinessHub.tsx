import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import {
  AlertCircle,
  ArrowLeft,
  Car,
  CheckCircle2,
  Circle,
  HeartPulse,
  Landmark,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  SquareCheck,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import {
  type ComplianceCategoryName,
  type VaultDocument,
  evaluateEssentialDocs,
} from '../utils/vaultReadiness';

const CHECKLIST_STORAGE_KEY = 'validiary-readiness-checklist';

const loadSavedChecklist = (): Record<string, boolean> => {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
};

const getCategoryIcon = (category: ComplianceCategoryName) => {
  switch (category) {
    case 'Identity & KYC':
      return <UserCheck size={22} />;
    case 'Banking & Nominee':
      return <Landmark size={22} />;
    case 'Insurance & Health':
      return <HeartPulse size={22} />;
    case 'Vehicle Compliance':
      return <Car size={22} />;
  }
};

const ReadinessHub: React.FC = () => {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [manualChecklist, setManualChecklist] = useState<Record<string, boolean>>(loadSavedChecklist);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get<VaultDocument[]>('/user/my-documents', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setDocuments(response.data || []);
      } catch (error) {
        toast.error('Failed to load vault documents for readiness audit.');
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, []);

  const toggleManualItem = (id: string) => {
    setManualChecklist((prev) => {
      const updated = { ...prev, [id]: !prev[id] };
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const readiness = evaluateEssentialDocs(documents, manualChecklist);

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
              Readiness Hub
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/simulator')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white rounded-xl font-bold text-sm transition-all shadow-md"
          >
            <SlidersHorizontal size={16} /> What-If Simulator
          </button>
          <ThemeToggle />
        </div>
      </nav>

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white dark:bg-[#18181b] p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#002366]/10 dark:bg-[#2563eb]/20 text-[#002366] dark:text-[#60a5fa] text-xs font-black uppercase tracking-widest">
              <ShieldCheck size={14} /> Compliance &amp; Readiness Engine
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Overall Vault Readiness
            </h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400 font-medium">
              Automatically matches uploaded vault documents against Indian compliance essentials and tracks manual KYC/nominee verifications.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0 bg-slate-50 dark:bg-zinc-900 px-6 py-4 rounded-2xl border border-slate-200 dark:border-[#27272a]">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                Readiness Score
              </p>
              <p className="text-4xl font-black text-[#002366] dark:text-white mt-0.5">
                {readiness.overallScore}%
              </p>
            </div>
            <div className="h-12 w-[1px] bg-slate-200 dark:bg-[#27272a]" />
            <div className="space-y-1 text-xs font-bold">
              <p className="text-emerald-700 dark:text-emerald-400">
                {readiness.autoDetectedCount} Verified in Vault
              </p>
              <p className="text-amber-700 dark:text-amber-400">
                {readiness.missingCount} Missing Uploads
              </p>
              <p className="text-[#002366] dark:text-[#60a5fa]">
                {readiness.manualCompletedCount}/{readiness.totalManualCount} Manual Checks
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] p-16 flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-[#002366] dark:text-[#60a5fa] mb-3" size={36} />
            <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">
              Auditing your vault documents...
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {readiness.categories.map((cat) => (
              <div
                key={cat.category}
                className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-2xl bg-[#002366]/10 dark:bg-[#2563eb]/20 text-[#002366] dark:text-[#60a5fa]">
                        {getCategoryIcon(cat.category)}
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-white">
                          {cat.category}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                          {cat.description}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] text-sm font-black text-[#002366] dark:text-white">
                      {cat.score}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-slate-100 dark:bg-zinc-900 rounded-full overflow-hidden mb-5">
                    <div
                      className="h-full bg-[#002366] dark:bg-[#2563eb] rounded-full transition-all duration-500"
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>

                  <div className="space-y-2.5 mb-5">
                    <p className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                      Vault Documents ({cat.autoDetectedItems.length}/{cat.uploadItems.length})
                    </p>
                    {cat.uploadItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-[#27272a]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {item.status === 'verified' ? (
                              <CheckCircle2
                                size={18}
                                className="text-emerald-600 dark:text-emerald-400 shrink-0"
                              />
                            ) : (
                              <AlertCircle
                                size={18}
                                className="text-amber-600 dark:text-amber-400 shrink-0"
                              />
                            )}
                            <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                              {item.label}
                            </span>
                          </div>

                          {item.status === 'verified' ? (
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shrink-0 ${
                                item.isExpired
                                  ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {item.isExpired ? 'Verified (Expired)' : 'Verified in Vault'}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 shrink-0">
                              Missing
                            </span>
                          )}
                        </div>

                        {item.status === 'missing' && (
                          <div className="mt-2 flex items-center justify-between gap-3 pl-7">
                            <p className="text-xs text-slate-600 dark:text-zinc-400">{item.guidance}</p>
                            <button
                              type="button"
                              onClick={() => navigate('/dashboard')}
                              className="text-xs font-black text-[#002366] dark:text-[#60a5fa] hover:underline shrink-0"
                            >
                              Upload
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                      Manual Verification Checklist
                    </p>
                    {cat.manualItems.map((manual) => (
                      <button
                        type="button"
                        key={manual.id}
                        onClick={() => toggleManualItem(manual.id)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                          manual.completed
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/50'
                            : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-[#27272a] hover:border-[#002366] dark:hover:border-[#2563eb]'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {manual.completed ? (
                            <SquareCheck size={18} className="text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle size={18} className="text-slate-400 dark:text-zinc-500" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-sm font-bold ${
                                manual.completed
                                  ? 'text-emerald-900 dark:text-emerald-200'
                                  : 'text-slate-900 dark:text-zinc-100'
                              }`}
                            >
                              {manual.label}
                            </span>
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                              {manual.completed ? 'Done' : 'Pending'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
                            {manual.guidance}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReadinessHub;
