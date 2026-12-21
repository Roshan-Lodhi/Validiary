import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const Register: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    const loadingToast = toast.loading('Creating account...');

    try {
      const response = await api.post('/auth/register', {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobileNumber: mobileNumber.trim(),
        password,
      });

      toast.success(
        response.data?.message || 'Account created successfully! Please log in.',
        { id: loadingToast }
      );
      navigate('/login');
    } catch (error: any) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        (typeof error.response?.data === 'string' ? error.response.data : null) ||
        'Registration failed. Please check your details.';
      toast.error(message, { id: loadingToast });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#09090b] p-4 font-sans transition-colors">
      <div className="bg-white dark:bg-[#18181b] p-8 sm:p-10 rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-[#27272a] relative transition-colors">
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <div className="flex flex-col items-center mb-8">
          <div className="mb-4 drop-shadow-md">
            <Logo width={60} height={60} />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#002366] dark:text-white">
            Validiary
          </h1>
          <p className="text-slate-500 dark:text-zinc-400 font-bold mt-1 tracking-widest uppercase text-xs">
            Create Account
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-4 top-4 text-slate-400 dark:text-zinc-400" size={18} />
            <input
              type="text"
              placeholder="Full Name"
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-[#002366]/15 dark:focus:ring-[#2563eb]/25 transition-all outline-none font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="relative">
            <Mail className="absolute left-4 top-4 text-slate-400 dark:text-zinc-400" size={18} />
            <input
              type="email"
              placeholder="Email Address"
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-[#002366]/15 dark:focus:ring-[#2563eb]/25 transition-all outline-none font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="relative">
            <Phone className="absolute left-4 top-4 text-slate-400 dark:text-zinc-400" size={18} />
            <input
              type="tel"
              placeholder="Mobile Number"
              className="w-full pl-12 pr-4 py-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-[#002366]/15 dark:focus:ring-[#2563eb]/25 transition-all outline-none font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-4 text-slate-400 dark:text-zinc-400" size={18} />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              className="w-full pl-12 pr-12 py-3.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-[#27272a] rounded-2xl focus:border-[#002366] dark:focus:border-[#2563eb] focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-[#002366]/15 dark:focus:ring-[#2563eb]/25 transition-all outline-none font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-3.5 p-1 text-slate-500 dark:text-zinc-400 hover:text-[#002366] dark:hover:text-white transition-colors rounded-lg"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white py-3.5 rounded-2xl font-black shadow-lg shadow-[#002366]/20 dark:shadow-[#2563eb]/20 transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={20} />
                Create Vault
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-slate-200 dark:border-[#27272a] pt-6">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-slate-600 dark:text-zinc-400 font-semibold hover:text-slate-900 dark:hover:text-zinc-200 transition-colors text-sm"
          >
            Already have an account?{' '}
            <span className="font-black text-[#002366] dark:text-[#60a5fa] hover:underline underline-offset-4">
              Login here
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Register;
