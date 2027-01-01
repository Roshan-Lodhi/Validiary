import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import {
  ArrowLeft,
  Bell,
  Camera,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

interface NotificationPreferences {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  reminderIntervals: number[];
  dailyReminderTime: string;
  categoryPreferences: Record<string, boolean>;
}

const REMINDER_MILESTONES = [
  { value: 30, label: '30d' },
  { value: 15, label: '15d' },
  { value: 7, label: '7d' },
  { value: 3, label: '3d' },
  { value: 1, label: '1d' },
  { value: 0, label: 'Expiry Day' },
  { value: -1, label: 'Post-Expiry' },
] as const;

const PREFERENCE_CATEGORIES = [
  'Personal',
  'Vehicle',
  'Business',
  'Health',
  'Education',
  'Finance',
] as const;

const DEFAULT_PREFERENCES: NotificationPreferences = {
  emailEnabled: true,
  inAppEnabled: true,
  reminderIntervals: [30, 15, 7, 3, 1, 0, -1],
  dailyReminderTime: '09:00',
  categoryPreferences: {
    Personal: true,
    Vehicle: true,
    Business: true,
    Health: true,
    Education: true,
    Finance: true,
  },
};

const Profile: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [userRole, setUserRole] = useState<string>('ADMIN');

  const [showPassword, setShowPassword] = useState(false);
  const [profilePicPreview, setProfilePicPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [loadingPrefs, setLoadingPrefs] = useState(true);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [isTriggeringTest, setIsTriggeringTest] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfileAndPreferences = async () => {
      const token = localStorage.getItem('token');
      try {
        const [profileRes, prefsRes] = await Promise.all([
          api.get('/user/profile', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          api.get('/notifications/preferences', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setName(profileRes.data.fullName || '');
        setEmail(profileRes.data.email || '');
        setPhone(profileRes.data.mobileNumber || '');
        setUserRole(profileRes.data.role || 'ADMIN');

        if (prefsRes.data) {
          setPreferences({
            emailEnabled: Boolean(prefsRes.data.emailEnabled),
            inAppEnabled: Boolean(prefsRes.data.inAppEnabled),
            reminderIntervals: Array.isArray(prefsRes.data.reminderIntervals)
              ? prefsRes.data.reminderIntervals
              : DEFAULT_PREFERENCES.reminderIntervals,
            dailyReminderTime: prefsRes.data.dailyReminderTime || '09:00',
            categoryPreferences: {
              ...DEFAULT_PREFERENCES.categoryPreferences,
              ...(prefsRes.data.categoryPreferences || {}),
            },
          });
        }
      } catch (error) {
        console.error('Profile/preferences fetch error', error);
      } finally {
        setLoadingPrefs(false);
      }
    };
    fetchProfileAndPreferences();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProfilePicPreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const loadingToast = toast.loading('Updating Profile...');

    try {
      const token = localStorage.getItem('token');
      await api.put(
        '/user/profile/update',
        { fullName: name, password, phone },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Profile Updated Successfully!', { id: loadingToast });
      setPassword('');
    } catch (error) {
      toast.error('Failed to update profile.', { id: loadingToast });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleInterval = (interval: number) => {
    setPreferences((prev) => {
      const exists = prev.reminderIntervals.includes(interval);
      const updated = exists
        ? prev.reminderIntervals.filter((item) => item !== interval)
        : [...prev.reminderIntervals, interval];
      return { ...prev, reminderIntervals: updated };
    });
  };

  const toggleCategoryPref = (category: string) => {
    setPreferences((prev) => ({
      ...prev,
      categoryPreferences: {
        ...prev.categoryPreferences,
        [category]: !prev.categoryPreferences[category],
      },
    }));
  };

  const handleSavePreferences = async () => {
    setIsSavingPrefs(true);
    const loadingToast = toast.loading('Saving notification preferences...');
    try {
      const token = localStorage.getItem('token');
      const response = await api.put('/notifications/preferences', preferences, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data) {
        setPreferences({
          emailEnabled: Boolean(response.data.emailEnabled),
          inAppEnabled: Boolean(response.data.inAppEnabled),
          reminderIntervals: response.data.reminderIntervals || preferences.reminderIntervals,
          dailyReminderTime: response.data.dailyReminderTime || preferences.dailyReminderTime,
          categoryPreferences: {
            ...DEFAULT_PREFERENCES.categoryPreferences,
            ...(response.data.categoryPreferences || {}),
          },
        });
      }
      toast.success('Notification preferences saved!', { id: loadingToast });
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save preferences.', {
        id: loadingToast,
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleTestTrigger = async () => {
    setIsTriggeringTest(true);
    const loadingToast = toast.loading('Running expiry alert check...');
    try {
      const token = localStorage.getItem('token');
      const response = await api.post(
        '/notifications/test-trigger',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(response.data?.message || 'Expiry alert check completed!', {
        id: loadingToast,
      });
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to trigger expiry check.', {
        id: loadingToast,
      });
    } finally {
      setIsTriggeringTest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] text-neutral-950 dark:text-zinc-100 p-6 font-sans transition-colors">
      <nav className="max-w-3xl mx-auto flex items-center justify-between mb-8">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-100 dark:border-[#27272a] text-gray-600 dark:text-zinc-200 font-bold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-all"
        >
          <ArrowLeft size={20} /> Back to Vault
        </button>
        <ThemeToggle />
      </nav>

      <div className="max-w-3xl mx-auto space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white dark:bg-[#18181b] rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-[#27272a] overflow-hidden"
        >
          <div className="h-32 w-full relative bg-[#002366] dark:bg-zinc-900 border-b border-transparent dark:border-[#27272a]">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent mix-blend-overlay" />
          </div>

          <div className="px-8 pb-8 relative">
            <div className="w-28 h-28 bg-white dark:bg-zinc-900 rounded-3xl shadow-xl flex items-center justify-center border-4 border-white dark:border-[#18181b] absolute -top-14 left-8 text-blue-600 dark:text-zinc-100 overflow-hidden group">
              {profilePicPreview ? (
                <img src={profilePicPreview} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-blue-50 dark:bg-zinc-800 flex items-center justify-center">
                  <User size={40} />
                </div>
              )}

              <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera className="text-white mb-1" size={24} />
                <span className="text-[10px] text-white font-bold tracking-widest">CHANGE</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
              </label>
            </div>

            <div className="pt-20 mb-8">
              <h2 className="text-3xl font-black text-gray-800 dark:text-zinc-100">Account Settings</h2>
              <p className="text-gray-500 dark:text-zinc-400 font-medium">
                Update your personal details and keep your vault secure.
              </p>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="relative">
                <User className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                <input
                  type="text"
                  placeholder="Full Name"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-4 focus:ring-[#002366]/10 dark:focus:ring-[#2563eb]/20 transition-all outline-none font-medium text-gray-700 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="relative">
                <Mail className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                <input
                  type="email"
                  placeholder="Email Address"
                  disabled
                  className="w-full pl-12 pr-32 py-4 bg-gray-100 dark:bg-zinc-900/60 border border-transparent dark:border-[#27272a] rounded-2xl text-gray-500 dark:text-zinc-400 cursor-not-allowed font-medium"
                  value={email}
                />
                <span className="absolute right-4 top-4 text-xs font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">
                  Unchangeable
                </span>
              </div>

              <div className="relative">
                <Phone className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                <input
                  type="tel"
                  placeholder="Contact Number"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-4 focus:ring-[#002366]/10 dark:focus:ring-[#2563eb]/20 transition-all outline-none font-medium text-gray-700 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="New Password (Leave blank to keep current)"
                  className="w-full pl-12 pr-12 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-4 focus:ring-[#002366]/10 dark:focus:ring-[#2563eb]/20 transition-all outline-none font-medium text-gray-700 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-4 text-gray-400 dark:text-zinc-400 hover:text-gray-600 dark:hover:text-zinc-100 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className={`w-full py-4 rounded-2xl font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white mt-6 shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 ${
                  isSaving ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                <Save size={20} /> {isSaving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="bg-white dark:bg-[#18181b] rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-[#27272a] p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-[#002366]/10 dark:bg-[#2563eb]/20 text-[#002366] dark:text-[#60a5fa]">
                <Bell size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-gray-800 dark:text-zinc-100">
                  Notification Preferences
                </h2>
                <p className="text-sm text-gray-500 dark:text-zinc-400 font-medium">
                  Control expiry alert channels, reminder milestones, and document categories.
                </p>
              </div>
            </div>

            {userRole === 'ADMIN' && (
              <button
                type="button"
                onClick={handleTestTrigger}
                disabled={isTriggeringTest}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-[#002366] dark:text-zinc-100 border border-slate-200 dark:border-[#27272a] transition-colors disabled:opacity-60"
              >
                {isTriggeringTest ? (
                  <Loader2 className="animate-spin" size={14} />
                ) : (
                  <Sparkles size={14} />
                )}
                Run Alert Check
              </button>
            )}
          </div>

          {loadingPrefs ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="animate-spin text-[#002366] dark:text-[#60a5fa]" size={28} />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setPreferences((prev) => ({ ...prev, emailEnabled: !prev.emailEnabled }))
                  }
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                    preferences.emailEnabled
                      ? 'bg-[#002366]/5 dark:bg-[#2563eb]/15 border-[#002366]/30 dark:border-[#2563eb]/50'
                      : 'bg-gray-50 dark:bg-zinc-900 border-gray-200 dark:border-[#27272a]'
                  }`}
                >
                  <div>
                    <p className="font-black text-sm text-gray-900 dark:text-zinc-100">
                      Email Alerts
                    </p>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                      Send SMTP HTML expiry emails
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                      preferences.emailEnabled
                        ? 'bg-[#002366] dark:bg-[#2563eb] text-white'
                        : 'bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400'
                    }`}
                  >
                    {preferences.emailEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPreferences((prev) => ({ ...prev, inAppEnabled: !prev.inAppEnabled }))
                  }
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                    preferences.inAppEnabled
                      ? 'bg-[#002366]/5 dark:bg-[#2563eb]/15 border-[#002366]/30 dark:border-[#2563eb]/50'
                      : 'bg-gray-50 dark:bg-zinc-900 border-gray-200 dark:border-[#27272a]'
                  }`}
                >
                  <div>
                    <p className="font-black text-sm text-gray-900 dark:text-zinc-100">
                      In-App Alerts
                    </p>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                      Show alerts in Notification Bell
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                      preferences.inAppEnabled
                        ? 'bg-[#002366] dark:bg-[#2563eb] text-white'
                        : 'bg-gray-200 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400'
                    }`}
                  >
                    {preferences.inAppEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-zinc-400 mb-3">
                  Reminder Milestones
                </p>
                <div className="flex flex-wrap gap-2">
                  {REMINDER_MILESTONES.map((milestone) => {
                    const active = preferences.reminderIntervals.includes(milestone.value);
                    return (
                      <button
                        type="button"
                        key={milestone.value}
                        onClick={() => toggleInterval(milestone.value)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black border transition-all ${
                          active
                            ? 'bg-[#002366] dark:bg-[#2563eb] text-white border-[#002366] dark:border-[#2563eb] shadow-sm'
                            : 'bg-gray-50 dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-[#27272a] hover:border-[#002366] dark:hover:border-[#2563eb]'
                        }`}
                      >
                        {milestone.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="daily-reminder-time"
                  className="block text-xs font-black uppercase tracking-widest text-gray-500 dark:text-zinc-400 mb-2"
                >
                  Daily Reminder Time
                </label>
                <div className="relative max-w-xs">
                  <Clock className="absolute left-4 top-3.5 text-gray-400 dark:text-zinc-500" size={18} />
                  <input
                    id="daily-reminder-time"
                    type="time"
                    value={preferences.dailyReminderTime}
                    onChange={(e) =>
                      setPreferences((prev) => ({
                        ...prev,
                        dailyReminderTime: e.target.value,
                      }))
                    }
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] outline-none font-bold text-gray-800 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-zinc-400 mb-3">
                  Category Notifications
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PREFERENCE_CATEGORIES.map((category) => {
                    const enabled = Boolean(preferences.categoryPreferences[category]);
                    return (
                      <button
                        type="button"
                        key={category}
                        onClick={() => toggleCategoryPref(category)}
                        className={`px-3.5 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-between ${
                          enabled
                            ? 'bg-[#002366] dark:bg-[#2563eb] text-white border-[#002366] dark:border-[#2563eb]'
                            : 'bg-gray-50 dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-[#27272a]'
                        }`}
                      >
                        <span>{category}</span>
                        <span
                          className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                            enabled
                              ? 'bg-white/20 text-white'
                              : 'bg-gray-200 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400'
                          }`}
                        >
                          {enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSavePreferences}
                disabled={isSavingPrefs}
                className="w-full py-4 rounded-2xl font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSavingPrefs ? (
                  <>
                    <Loader2 className="animate-spin" size={20} /> Saving Preferences...
                  </>
                ) : (
                  <>
                    <Save size={20} /> Save Notification Preferences
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
