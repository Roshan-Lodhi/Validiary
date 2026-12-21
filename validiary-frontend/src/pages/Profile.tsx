import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { User, Mail, Lock, ArrowLeft, Save, Phone, Camera, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

const Profile: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [profilePicPreview, setProfilePicPreview] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get('/user/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setName(response.data.fullName || '');
        setEmail(response.data.email || '');
        setPhone(response.data.mobileNumber || '');
      } catch (error) {
        console.error('Profile fetch error', error);
      }
    };
    fetchProfile();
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

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-3xl mx-auto bg-white dark:bg-[#18181b] rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-[#27272a] overflow-hidden"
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
    </div>
  );
};

export default Profile;
