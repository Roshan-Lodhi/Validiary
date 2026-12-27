import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import {
  ArrowLeft,
  BookmarkPlus,
  CalendarClock,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import {
  type TimelineSimulationResult,
  type VaultDocument,
  simulateVaultTimeline,
} from '../utils/vaultReadiness';

interface SavedSnapshot {
  id: string;
  createdAt: string;
  daysForward: number;
  penaltyPerDoc: number;
  autoRenewCategories: string[];
  baseline: TimelineSimulationResult;
  simulated: TimelineSimulationResult;
}

const ALL_CATEGORIES = ['Personal', 'Vehicle', 'Business', 'Health'] as const;

const formatInr = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN')}`;

const VaultSimulatorPage: React.FC = () => {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);

  const [daysForward, setDaysForward] = useState<number>(90);
  const [penaltyPerDoc, setPenaltyPerDoc] = useState<number>(1500);
  const [autoRenewMap, setAutoRenewMap] = useState<Record<string, boolean>>({
    Personal: false,
    Vehicle: false,
    Business: false,
    Health: false,
  });

  const [snapshots, setSnapshots] = useState<SavedSnapshot[]>([]);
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
        toast.error('Failed to load vault documents for simulation.');
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, []);

  const enabledAutoRenewCategories = ALL_CATEGORIES.filter((cat) => autoRenewMap[cat]);

  const baseline = simulateVaultTimeline(documents, 0, [], penaltyPerDoc);
  const simulated = simulateVaultTimeline(
    documents,
    daysForward,
    enabledAutoRenewCategories,
    penaltyPerDoc
  );

  const healthDelta = simulated.healthScore - baseline.healthScore;
  const expiredDelta = simulated.expiredCount - baseline.expiredCount;
  const penaltyAvoided = baseline.estimatedPenaltyInr - simulated.estimatedPenaltyInr;

  const toggleCategoryAutoRenew = (category: string) => {
    setAutoRenewMap((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleSaveSnapshot = () => {
    const snapshot: SavedSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      daysForward,
      penaltyPerDoc,
      autoRenewCategories: [...enabledAutoRenewCategories],
      baseline,
      simulated,
    };
    setSnapshots((prev) => [snapshot, ...prev]);
    toast.success('Simulation snapshot saved!');
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots((prev) => prev.filter((item) => item.id !== id));
  };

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
              What-If Expiry Simulator
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/readiness')}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-100 rounded-xl font-bold text-sm transition-colors border border-slate-200 dark:border-[#27272a]"
          >
            <ShieldCheck size={16} /> Readiness Hub
          </button>
          <ThemeToggle />
        </div>
      </nav>

      <div className="max-w-6xl mx-auto space-y-6">
        {loading ? (
          <div className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] p-16 flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-[#002366] dark:text-[#60a5fa] mb-3" size={36} />
            <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">
              Loading your vault timeline...
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm p-6 space-y-6 select-none">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-[#002366]/10 dark:bg-[#2563eb]/20 text-[#002366] dark:text-[#60a5fa]">
                    <SlidersHorizontal size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      Simulation Controls
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      Adjust parameters to project future vault risk.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="days-horizon-slider"
                      className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 flex items-center gap-1.5"
                    >
                      <CalendarClock size={14} /> Time Horizon
                    </label>
                    <span className="text-sm font-black text-[#002366] dark:text-[#60a5fa]">
                      +{daysForward} days
                    </span>
                  </div>
                  <input
                    id="days-horizon-slider"
                    type="range"
                    min={0}
                    max={365}
                    step={1}
                    value={daysForward}
                    onChange={(e) => setDaysForward(Number(e.target.value))}
                    className="w-full accent-[#002366] dark:accent-[#2563eb] cursor-pointer"
                  />
                  <div className="flex justify-between gap-1.5 mt-2">
                    {[0, 30, 90, 180, 365].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setDaysForward(preset)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
                          daysForward === preset
                            ? 'bg-[#002366] dark:bg-[#2563eb] text-white border-[#002366] dark:border-[#2563eb]'
                            : 'bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-[#27272a] hover:bg-slate-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        +{preset}d
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-2.5">
                    Category Auto-Renewal
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {ALL_CATEGORIES.map((category) => {
                      const active = autoRenewMap[category];
                      return (
                        <button
                          type="button"
                          key={category}
                          onClick={() => toggleCategoryAutoRenew(category)}
                          className={`px-3.5 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-between ${
                            active
                              ? 'bg-[#002366] dark:bg-[#2563eb] text-white border-[#002366] dark:border-[#2563eb] shadow-sm'
                              : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-[#27272a] hover:border-[#002366] dark:hover:border-[#2563eb]'
                          }`}
                        >
                          <span>{category}</span>
                          <span
                            className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                            }`}
                          >
                            {active ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="penalty-slider"
                      className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300"
                    >
                      Late Penalty / Expired Doc
                    </label>
                    <span className="text-sm font-black text-[#002366] dark:text-[#60a5fa]">
                      {formatInr(penaltyPerDoc)}
                    </span>
                  </div>
                  <input
                    id="penalty-slider"
                    type="range"
                    min={500}
                    max={10000}
                    step={500}
                    value={penaltyPerDoc}
                    onChange={(e) => setPenaltyPerDoc(Number(e.target.value))}
                    className="w-full accent-[#002366] dark:accent-[#2563eb] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] font-bold text-slate-400 dark:text-zinc-500 mt-1">
                    <span>₹500</span>
                    <span>₹5,000</span>
                    <span>₹10,000</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="w-full py-3.5 rounded-2xl font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white transition-all shadow-lg flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <BookmarkPlus size={18} /> Save Simulation Snapshot
                </button>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm p-6 flex flex-col justify-between space-y-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">
                        Baseline vs. Simulated Future State
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        Comparing your current vault against +{daysForward} days forward.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black ${
                          healthDelta >= 0
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {healthDelta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                        {healthDelta >= 0 ? `+${healthDelta}%` : `${healthDelta}%`} Health Score
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black ${
                          expiredDelta <= 0
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {expiredDelta <= 0 ? `${expiredDelta}` : `+${expiredDelta}`} Expired Docs
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black ${
                          penaltyAvoided >= 0
                            ? 'bg-[#002366]/10 dark:bg-[#2563eb]/20 text-[#002366] dark:text-[#60a5fa]'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {penaltyAvoided >= 0
                          ? `${formatInr(penaltyAvoided)} Penalty Avoided`
                          : `+${formatInr(Math.abs(penaltyAvoided))} Added Penalty`}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] space-y-3">
                      <span className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-zinc-400">
                        Current Baseline (Day 0)
                      </span>
                      <p className="text-4xl font-black text-slate-900 dark:text-white">
                        {baseline.healthScore}%
                      </p>
                      <div className="space-y-1.5 text-xs font-bold">
                        <div className="flex justify-between text-slate-600 dark:text-zinc-300">
                          <span>Expired Documents</span>
                          <span className="text-red-600 dark:text-red-400">{baseline.expiredCount}</span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-zinc-300">
                          <span>Expiring Soon (&le;30d)</span>
                          <span className="text-amber-600 dark:text-amber-400">{baseline.expiringSoonCount}</span>
                        </div>
                        <div className="flex justify-between text-slate-600 dark:text-zinc-300">
                          <span>Valid Documents</span>
                          <span className="text-emerald-600 dark:text-emerald-400">{baseline.validCount}</span>
                        </div>
                        <div className="pt-2 border-t border-slate-200 dark:border-[#27272a] flex justify-between text-slate-800 dark:text-zinc-100">
                          <span>Estimated Penalty</span>
                          <span>{formatInr(baseline.estimatedPenaltyInr)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#002366]/5 dark:bg-[#2563eb]/10 border-2 border-[#002366]/25 dark:border-[#2563eb]/40 space-y-3">
                      <span className="text-[11px] font-black uppercase tracking-widest text-[#002366] dark:text-[#60a5fa]">
                        Simulated Future (+{daysForward}d)
                      </span>
                      <p className="text-4xl font-black text-[#002366] dark:text-white">
                        {simulated.healthScore}%
                      </p>
                      <div className="space-y-1.5 text-xs font-bold">
                        <div className="flex justify-between text-slate-700 dark:text-zinc-200">
                          <span>Projected Expired</span>
                          <span className="text-red-600 dark:text-red-400">{simulated.expiredCount}</span>
                        </div>
                        <div className="flex justify-between text-slate-700 dark:text-zinc-200">
                          <span>Projected Expiring Soon</span>
                          <span className="text-amber-600 dark:text-amber-400">{simulated.expiringSoonCount}</span>
                        </div>
                        <div className="flex justify-between text-slate-700 dark:text-zinc-200">
                          <span>Auto-Renewed Docs</span>
                          <span className="text-emerald-600 dark:text-emerald-400">{simulated.renewedByAutoCount}</span>
                        </div>
                        <div className="pt-2 border-t border-[#002366]/15 dark:border-[#2563eb]/30 flex justify-between text-[#002366] dark:text-white">
                          <span>Projected Penalty</span>
                          <span>{formatInr(simulated.estimatedPenaltyInr)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] space-y-3">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                    Health Score Comparison
                  </p>
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-zinc-400 mb-1">
                        <span>Current Baseline</span>
                        <span>{baseline.healthScore}%</span>
                      </div>
                      <div className="w-full h-3 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-500 dark:bg-zinc-500 rounded-full transition-all duration-300"
                          style={{ width: `${baseline.healthScore}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-bold text-[#002366] dark:text-[#60a5fa] mb-1">
                        <span>Simulated (+{daysForward}d)</span>
                        <span>{simulated.healthScore}%</span>
                      </div>
                      <div className="w-full h-3 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#002366] dark:bg-[#2563eb] rounded-full transition-all duration-300"
                          style={{ width: `${simulated.healthScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#18181b] rounded-3xl border border-slate-200 dark:border-[#27272a] shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Saved Simulation Snapshots ({snapshots.length})
                </h3>
              </div>

              {snapshots.length === 0 ? (
                <div className="py-8 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#27272a] text-slate-500 dark:text-zinc-400 text-sm font-medium">
                  No snapshots saved yet. Adjust controls above and click &ldquo;Save Simulation Snapshot&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {snapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-black uppercase tracking-wider text-[#002366] dark:text-[#60a5fa]">
                            +{snap.daysForward} Days Horizon
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteSnapshot(snap.id)}
                            aria-label="Delete snapshot"
                            className="p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <p className="text-2xl font-black text-slate-900 dark:text-white">
                          {snap.simulated.healthScore}%{' '}
                          <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                            (vs {snap.baseline.healthScore}% baseline)
                          </span>
                        </p>
                        <div className="mt-2 space-y-1 text-xs font-semibold text-slate-600 dark:text-zinc-300">
                          <p>
                            Expired: <strong>{snap.simulated.expiredCount}</strong> | Penalty:{' '}
                            <strong>{formatInr(snap.simulated.estimatedPenaltyInr)}</strong>
                          </p>
                          <p className="flex items-center gap-1">
                            <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400" />
                            Auto-Renew:{' '}
                            {snap.autoRenewCategories.length > 0
                              ? snap.autoRenewCategories.join(', ')
                              : 'None'}
                          </p>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
                        Saved at {snap.createdAt} • Penalty rate {formatInr(snap.penaltyPerDoc)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VaultSimulatorPage;
