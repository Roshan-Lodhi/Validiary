import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import toast from 'react-hot-toast';
import { Users, UserPlus, Shield, X, Trash2, ArrowLeft, Loader2, Eye, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

interface FamilyMember {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

const FamilySettings: React.FC = () => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('VIEWER');
  const [isAdding, setIsAdding] = useState(false);

  const navigate = useNavigate();

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/family/members', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMembers(response.data);
    } catch (error) {
      toast.error('Failed to load family members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.post(
        '/family/add-member',
        { fullName, email, role },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(response.data.message || 'Member added successfully!');
      setIsAddModalOpen(false);
      setFullName('');
      setEmail('');
      setRole('VIEWER');
      fetchMembers();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add member.');
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;

    try {
      const token = localStorage.getItem('token');
      await api.delete(`/family/remove-member/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Member removed successfully!');
      fetchMembers();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to remove member.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] text-neutral-950 dark:text-zinc-100 p-6 font-sans transition-colors">
      <nav className="max-w-4xl mx-auto flex items-center justify-between mb-8">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-100 dark:border-[#27272a] text-gray-600 dark:text-zinc-200 font-bold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-all"
        >
          <ArrowLeft size={20} /> Back to Vault
        </button>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white font-bold rounded-xl shadow-lg shadow-[#002366]/20 dark:shadow-[#2563eb]/20 transition-all active:scale-95"
          >
            <UserPlus size={20} /> Invite Member
          </button>
        </div>
      </nav>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto bg-white dark:bg-[#18181b] rounded-[2.5rem] shadow-xl border border-gray-100 dark:border-[#27272a] overflow-hidden"
      >
        <div className="p-8 border-b border-gray-100 dark:border-[#27272a] bg-gray-50/50 dark:bg-zinc-900/60 flex items-center gap-4">
          <div className="p-4 bg-indigo-100 dark:bg-zinc-800 text-indigo-600 dark:text-zinc-100 rounded-2xl border border-transparent dark:border-[#27272a]">
            <Users size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-gray-800 dark:text-zinc-100">Family &amp; Team Access</h2>
            <p className="text-gray-500 dark:text-zinc-400 font-medium mt-1">
              Manage who can view or edit your secure vault.
            </p>
          </div>
        </div>

        <div className="p-8">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-indigo-500 dark:text-zinc-300" size={40} />
            </div>
          ) : members.length === 0 ? (
            <div className="text-center py-10 text-gray-500 dark:text-zinc-400">No members found.</div>
          ) : (
            <div className="space-y-4">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-5 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-[#27272a] rounded-2xl shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-50 dark:bg-zinc-800 text-blue-600 dark:text-zinc-100 flex items-center justify-center rounded-full font-black text-lg border border-transparent dark:border-[#27272a]">
                      {(member.fullName || member.email || '?').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-gray-800 dark:text-zinc-100">{member.fullName}</h4>
                      <p className="text-sm text-gray-500 dark:text-zinc-400 font-medium">{member.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span
                      className={`px-3 py-1 text-xs font-black uppercase tracking-widest rounded-lg flex items-center gap-1 ${
                        member.role === 'ADMIN'
                          ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                          : member.role === 'EDITOR'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          : 'bg-green-100 dark:bg-emerald-950/60 text-green-700 dark:text-emerald-300'
                      }`}
                    >
                      {member.role === 'ADMIN' && <Shield size={14} />}
                      {member.role === 'EDITOR' && <Edit3 size={14} />}
                      {member.role === 'VIEWER' && <Eye size={14} />}
                      {member.role}
                    </span>

                    {member.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member.id)}
                        className="p-2 text-red-500 dark:text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-all"
                        title="Remove Member"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {isAddModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="bg-white dark:bg-[#18181b] border border-transparent dark:border-[#27272a] p-8 rounded-[2.5rem] max-w-md w-full shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="absolute right-6 top-6 p-2 text-gray-400 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X size={24} />
              </button>

              <div className="w-16 h-16 bg-indigo-50 dark:bg-zinc-900 text-indigo-600 dark:text-zinc-100 border border-transparent dark:border-[#27272a] rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <UserPlus size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-800 dark:text-zinc-100 mb-2">Invite Member</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 font-medium mb-6">
                Send an invite to grant access to your vault.
              </p>

              <form onSubmit={handleAddMember} className="space-y-4">
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  className="w-full px-5 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-indigo-200 dark:focus:border-zinc-500 focus:bg-white dark:focus:bg-zinc-900 outline-none font-medium text-gray-700 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-5 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-indigo-200 dark:focus:border-zinc-500 focus:bg-white dark:focus:bg-zinc-900 outline-none font-medium text-gray-700 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-5 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] rounded-2xl focus:border-indigo-200 dark:focus:border-zinc-500 focus:bg-white dark:focus:bg-zinc-900 outline-none font-bold text-gray-700 dark:text-zinc-100 cursor-pointer"
                >
                  <option value="VIEWER">Viewer (Can only view/download)</option>
                  <option value="EDITOR">Editor (Can add/edit documents)</option>
                </select>

                <button
                  type="submit"
                  disabled={isAdding}
                  className="w-full py-4 mt-2 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white font-black rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isAdding ? <Loader2 className="animate-spin" size={20} /> : 'Send Invite'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FamilySettings;
