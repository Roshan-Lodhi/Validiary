import toast from 'react-hot-toast';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { FileText, LogOut, Plus, X, Calendar, Hash, Tag, Upload, Eye, Search, Trash2, LayoutGrid, Edit3, AlertCircle, CheckCircle2, Clock, EyeOff, Activity, ShieldAlert, Loader2, User, Share2, Copy, ShieldCheck, ChevronDown, Users, Bell, CheckCheck, ExternalLink, SlidersHorizontal, AlarmClock } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import { isPdfUrl } from '../utils/media';
import { motion, AnimatePresence } from 'framer-motion';
import Tesseract from 'tesseract.js';

interface Document {
  id: string;
  documentType: string;
  documentNumber: string;
  expiryDate: string;
  category?: string;
  imageUrl?: string;
}

interface NotificationItem {
  id: string;
  userId?: string;
  documentId?: string;
  title?: string;
  message: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
}

const isAlertRead = (alert: NotificationItem): boolean => Boolean(alert.read ?? alert.isRead);

const formatAlertTime = (createdAt?: string): string => {
  if (!createdAt) return '';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const Dashboard: React.FC = () => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [docToDelete, setDocToDelete] = useState<string | null>(null);

  const [documents, setDocuments] = useState<Document[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  const [docType, setDocType] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [category, setCategory] = useState('Personal');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [privacyMode, setPrivacyMode] = useState(true);

  const [isScanning, setIsScanning] = useState(false);

  const [shareDocId, setShareDocId] = useState<string | null>(null);
  const [shareDuration, setShareDuration] = useState('10m');
  const [shareLink, setShareLink] = useState('');
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);

  const navigate = useNavigate();
  const categories = ['Personal', 'Vehicle', 'Business', 'Health', 'Education', 'Finance'];

  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('token');

      const userRes = await api.get('/family/me', { headers: { Authorization: `Bearer ${token}` } });
      setCurrentUser(userRes.data);

      const docsRes = await api.get('/user/my-documents', { headers: { Authorization: `Bearer ${token}` } });
      setDocuments(docsRes.data);

      const alertsRes = await api.get<NotificationItem[]>('/notifications/my-alerts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const sortedAlerts = [...(alertsRes.data || [])].sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
      setNotifications(sortedAlerts);
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  const unreadCount = notifications.filter((alert) => !isAlertRead(alert)).length;

  const handleMarkAsRead = async (alert: NotificationItem) => {
    if (isAlertRead(alert)) return;
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === alert.id ? { ...item, read: true, isRead: true } : item
      )
    );
    try {
      const token = localStorage.getItem('token');
      await api.put(`/notifications/mark-read/${alert.id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    setNotifications((prev) =>
      prev.map((item) => ({ ...item, read: true, isRead: true }))
    );
    try {
      const token = localStorage.getItem('token');
      await api.put('/notifications/mark-all-read', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const performOCR = async () => {
      if (!selectedFile || !selectedFile.type.startsWith('image/')) return;

      setIsScanning(true);
      try {
        const result = await Tesseract.recognize(selectedFile, 'eng');
        const text = result.data.text.toUpperCase();

        const panMatch = text.match(/[A-Z]{5}[0-9]{4}[A-Z]{1}/);
        const aadhaarMatch = text.match(/\b\d{4}\s?\d{4}\s?\d{4}\b/);

        if (panMatch) {
          setDocNumber(panMatch[0]);
          setDocType('PAN Card');
        } else if (aadhaarMatch) {
          setDocNumber(aadhaarMatch[0].replace(/\s/g, ''));
          setDocType('Aadhaar Card');
        }
      } catch (error) {
        console.error('OCR Failed:', error);
      } finally {
        setIsScanning(false);
      }
    };

    performOCR();
  }, [selectedFile]);

  const handleEditClick = (doc: Document) => {
    setDocType(doc.documentType);
    setDocNumber(doc.documentNumber);
    setExpiry(doc.expiryDate);
    setCategory(doc.category || 'Personal');
    setEditingDocId(doc.id);
    setIsModalOpen(true);
  };

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('documentType', docType);
    formData.append('documentNumber', docNumber);
    formData.append('expiryDate', expiry);
    formData.append('category', category);
    if (selectedFile) formData.append('file', selectedFile);

    try {
      if (editingDocId) {
        await api.put(`/user/update-document/${editingDocId}`, formData, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Document Updated Successfully!');
      } else {
        await api.post('/user/add-document', formData, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Document Saved Successfully!');
      }
      closeModal();
      fetchInitialData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Operation failed. Check details.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!docToDelete) return;
    try {
      const token = localStorage.getItem('token');
      await api.delete(`/user/delete-document/${docToDelete}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Document moved to trash!');
      setDocToDelete(null);
      fetchInitialData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete document.');
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setDocType('');
    setDocNumber('');
    setExpiry('');
    setCategory('Personal');
    setSelectedFile(null);
    setEditingDocId(null);
  };

  const getExpiryStatus = (dateString: string) => {
    if (!dateString) {
      return {
        status: 'Unknown',
        color: 'text-gray-600 dark:text-zinc-300',
        bg: 'bg-gray-100 dark:bg-zinc-800',
        Icon: Calendar,
        iconColor: 'text-gray-500 dark:text-zinc-400',
      };
    }
    const expiryDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        status: 'Expired',
        color: 'text-red-700 dark:text-red-300',
        bg: 'bg-red-100 dark:bg-red-950/60',
        Icon: AlertCircle,
        iconColor: 'text-red-500 dark:text-red-400',
      };
    } else if (diffDays <= 30) {
      return {
        status: 'Expiring Soon',
        color: 'text-amber-700 dark:text-amber-300',
        bg: 'bg-amber-100 dark:bg-amber-950/60',
        Icon: Clock,
        iconColor: 'text-amber-500 dark:text-amber-400',
      };
    }
    return {
      status: 'Valid',
      color: 'text-green-700 dark:text-emerald-300',
      bg: 'bg-green-100 dark:bg-emerald-950/60',
      Icon: CheckCircle2,
      iconColor: 'text-green-500 dark:text-emerald-400',
    };
  };

  const maskNumber = (num: string) => {
    if (!privacyMode || num.length <= 4) return num;
    return '•'.repeat(num.length - 4) + num.slice(-4);
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.documentType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.documentNumber.includes(searchTerm);
    const matchesCategory = filterCategory === 'All' || (doc.category || 'Personal') === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const calculateVaultHealth = () => {
    let score = 100;
    const issues: string[] = [];
    const missingDocs: string[] = [];

    const expiringSoonCount = documents.filter((d) => getExpiryStatus(d.expiryDate).status === 'Expiring Soon').length;
    const expiredCount = documents.filter((d) => getExpiryStatus(d.expiryDate).status === 'Expired').length;

    if (expiredCount > 0) {
      score -= expiredCount * 15;
      issues.push(`${expiredCount} document(s) expired`);
    }
    if (expiringSoonCount > 0) {
      score -= expiringSoonCount * 5;
      issues.push(`${expiringSoonCount} document(s) expiring soon`);
    }

    const docTypes = documents.map((d) => d.documentType.toLowerCase());
    if (!docTypes.some((t) => t.includes('pan'))) missingDocs.push('PAN Card');
    if (!docTypes.some((t) => t.includes('driving') || t.includes('license') || t.includes('dl'))) missingDocs.push('Driving License');
    if (!docTypes.some((t) => t.includes('voter'))) missingDocs.push('Voter ID');

    if (missingDocs.length > 0) score -= missingDocs.length * 2;
    score = Math.max(0, score);
    return { score, issues, missingDocs };
  };

  const vaultHealth = calculateVaultHealth();

  const handleGenerateShareLink = async () => {
    if (!shareDocId) return;
    setIsGeneratingLink(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.post(`/user/share-document/${shareDocId}?duration=${shareDuration}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const link = `${window.location.origin}/shared/${response.data.shareToken}`;
      setShareLink(link);
      toast.success('Secure link generated successfully!');
    } catch (error) {
      toast.error('Failed to generate link.');
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareLink);
    toast.success('Link copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] text-neutral-950 dark:text-zinc-100 p-6 font-sans relative transition-colors">
      <nav className="max-w-6xl mx-auto flex justify-between items-center bg-white dark:bg-[#18181b] p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-[#27272a] mb-6 relative z-50 transition-colors">
        <div className="flex items-center gap-3">
          <Logo width={38} height={38} className="drop-shadow-sm transition-transform hover:scale-105" />
          <h1 className="text-2xl font-black tracking-tight text-[#002366] dark:text-white">Validiary</h1>
        </div>

        <div className="flex gap-2.5 items-center">
          <button
            type="button"
            onClick={() => setPrivacyMode(!privacyMode)}
            className={`p-2.5 rounded-xl border transition-all ${
              privacyMode
                ? 'bg-indigo-50 dark:bg-zinc-800 text-indigo-600 dark:text-zinc-100 border-indigo-100 dark:border-[#27272a]'
                : 'bg-gray-100 dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border-gray-200 dark:border-[#27272a] hover:bg-gray-200 dark:hover:bg-zinc-800'
            }`}
            title="Toggle Privacy Mode"
          >
            {privacyMode ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>

          <ThemeToggle />

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen((prev) => !prev);
                setIsProfileMenuOpen(false);
              }}
              className={`relative p-2.5 rounded-xl border transition-all flex items-center justify-center ${
                isNotificationsOpen
                  ? 'bg-neutral-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-neutral-900 dark:border-zinc-100'
                  : 'bg-white dark:bg-[#18181b] text-neutral-900 dark:text-zinc-100 border-neutral-200 dark:border-[#27272a] hover:bg-neutral-100 dark:hover:bg-zinc-800'
              }`}
              title="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-[10px] font-black flex items-center justify-center border-2 border-white dark:border-[#18181b] shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {isNotificationsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-[#18181b] rounded-2xl shadow-2xl border border-neutral-200 dark:border-[#27272a] overflow-hidden z-50"
                >
                  <div className="px-4 py-3.5 bg-neutral-50 dark:bg-zinc-900 border-b border-neutral-200 dark:border-[#27272a] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-neutral-900 dark:text-zinc-100 tracking-tight">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-[10px] font-bold">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      disabled={unreadCount === 0}
                      className="text-xs font-bold text-neutral-700 dark:text-zinc-300 hover:text-black dark:hover:text-white disabled:text-neutral-300 dark:disabled:text-zinc-600 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                    >
                      <CheckCheck size={14} />
                      Mark all as read
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 dark:divide-[#27272a]">
                    {notifications.length === 0 ? (
                      <div className="px-5 py-10 text-center">
                        <Bell size={24} className="mx-auto text-neutral-300 dark:text-zinc-600 mb-2" />
                        <p className="text-sm font-semibold text-neutral-500 dark:text-zinc-400">No alerts right now</p>
                        <p className="text-xs text-neutral-400 dark:text-zinc-500 mt-0.5">
                          Document expiry alerts will appear here.
                        </p>
                      </div>
                    ) : (
                      notifications.map((alert) => {
                        const read = isAlertRead(alert);
                        const timestamp = formatAlertTime(alert.createdAt);
                        return (
                          <button
                            type="button"
                            key={alert.id}
                            onClick={() => handleMarkAsRead(alert)}
                            className={`w-full text-left px-4 py-3.5 transition-colors flex items-start gap-3 ${
                              read
                                ? 'bg-white dark:bg-[#18181b] hover:bg-neutral-50 dark:hover:bg-zinc-900/60'
                                : 'bg-neutral-100 dark:bg-zinc-900 hover:bg-neutral-200/70 dark:hover:bg-zinc-800 border-l-2 border-l-black dark:border-l-white'
                            }`}
                          >
                            <span
                              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                read ? 'bg-neutral-300 dark:bg-zinc-700' : 'bg-black dark:bg-white'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              {alert.title && (
                                <p
                                  className={`text-xs uppercase tracking-wider mb-0.5 truncate ${
                                    read
                                      ? 'font-semibold text-neutral-500 dark:text-zinc-400'
                                      : 'font-black text-neutral-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {alert.title}
                                </p>
                              )}
                              <p
                                className={`text-sm leading-snug ${
                                  read
                                    ? 'font-normal text-neutral-500 dark:text-zinc-400'
                                    : 'font-bold text-neutral-950 dark:text-white'
                                }`}
                              >
                                {alert.message}
                              </p>
                              {timestamp && (
                                <p className="text-[11px] text-neutral-400 dark:text-zinc-500 mt-1 font-medium">
                                  {timestamp}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {currentUser?.role !== 'VIEWER' && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-[#002366]/20 dark:shadow-[#2563eb]/20 active:scale-95"
            >
              <Plus size={20} /> Add New
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen((prev) => !prev);
                setIsNotificationsOpen(false);
              }}
              className="p-2.5 bg-blue-50 dark:bg-zinc-900 text-blue-600 dark:text-zinc-100 border border-transparent dark:border-[#27272a] hover:bg-blue-600 hover:text-white dark:hover:bg-zinc-800 rounded-xl transition-all flex items-center justify-center"
            >
              <User size={20} />
            </button>

            <AnimatePresence>
              {isProfileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-3 w-48 bg-white dark:bg-[#18181b] rounded-2xl shadow-2xl border border-gray-100 dark:border-[#27272a] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="w-full text-left px-5 py-3 hover:bg-gray-50 dark:hover:bg-zinc-800 flex items-center gap-3 text-gray-700 dark:text-zinc-200 font-bold transition-colors"
                  >
                    <User size={18} /> My Profile
                  </button>
                  <div className="h-[1px] w-full bg-gray-100 dark:bg-[#27272a]" />
                  <button
                    type="button"
                    onClick={() => navigate('/family')}
                    className="w-full text-left px-5 py-3 hover:bg-gray-50 dark:hover:bg-zinc-800 flex items-center gap-3 text-gray-700 dark:text-zinc-200 font-bold transition-colors"
                  >
                    <Users size={18} /> Family Access
                  </button>
                  <div className="h-[1px] w-full bg-gray-100 dark:bg-[#27272a]" />
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem('token');
                      navigate('/login');
                    }}
                    className="w-full text-left px-5 py-3 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-3 text-red-600 dark:text-red-400 font-bold transition-colors"
                  >
                    <LogOut size={18} /> Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-6xl mx-auto mb-8"
      >
        <div className="bg-white dark:bg-[#18181b] p-6 rounded-3xl border border-gray-100 dark:border-[#27272a] shadow-sm flex flex-col md:flex-row gap-8 items-center relative overflow-hidden transition-colors">
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-blue-50 dark:bg-zinc-800/40 rounded-full blur-3xl opacity-50 pointer-events-none" />
          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="relative flex items-center justify-center w-32 h-32">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  fill="transparent"
                  className="stroke-slate-100 dark:stroke-zinc-800"
                  strokeWidth="12"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  fill="transparent"
                  stroke={vaultHealth.score >= 80 ? '#22c55e' : vaultHealth.score >= 50 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="12"
                  strokeDasharray="351.86"
                  strokeDashoffset={351.86 - (351.86 * vaultHealth.score) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-black text-gray-800 dark:text-zinc-100">{vaultHealth.score}%</span>
              </div>
            </div>
            <p className="text-sm font-bold text-gray-500 dark:text-zinc-400 mt-2 tracking-widest uppercase">
              Vault Health
            </p>
          </div>

          <div className="flex-1 w-full flex flex-col sm:flex-row gap-6 z-10">
            <div className="flex-1 bg-red-50/50 dark:bg-red-950/25 p-4 rounded-2xl border border-red-100/50 dark:border-red-900/40">
              <h4 className="text-red-700 dark:text-red-300 font-black text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
                <ShieldAlert size={16} /> Urgent Attention
              </h4>
              {vaultHealth.issues.length === 0 ? (
                <p className="text-sm text-green-600 dark:text-emerald-400 font-medium flex items-center gap-2">
                  <CheckCircle2 size={16} /> All documents are valid and up to date!
                </p>
              ) : (
                <ul className="space-y-2">
                  {vaultHealth.issues.map((issue, idx) => (
                    <li key={idx} className="text-sm text-red-600 dark:text-red-300 font-medium flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400" /> {issue}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex-1 bg-indigo-50/50 dark:bg-zinc-900 p-4 rounded-2xl border border-indigo-100/50 dark:border-[#27272a] flex flex-col justify-between gap-3">
              <div>
                <h4 className="text-indigo-700 dark:text-zinc-100 font-black text-sm uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Activity size={16} /> AI Suggestions
                </h4>
                {vaultHealth.missingDocs.length === 0 ? (
                  <p className="text-sm text-indigo-600 dark:text-zinc-300 font-medium">Your vault looks complete!</p>
                ) : (
                  <div>
                    <p className="text-xs text-indigo-500 dark:text-zinc-400 font-bold mb-2">
                      Consider uploading missing documents:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {vaultHealth.missingDocs.map((doc, idx) => (
                        <span
                          key={idx}
                          className="text-xs bg-indigo-100 dark:bg-zinc-800 text-indigo-700 dark:text-zinc-200 px-2.5 py-1 rounded-lg font-bold border border-transparent dark:border-[#27272a]"
                        >
                          + Add {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-indigo-100/70 dark:border-[#27272a]">
                <button
                  type="button"
                  onClick={() => navigate('/readiness')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white transition-colors shadow-sm"
                >
                  <ShieldCheck size={14} /> Readiness Hub
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/simulator')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-[#002366] dark:text-zinc-100 border border-slate-200 dark:border-[#27272a] transition-colors"
                >
                  <SlidersHorizontal size={14} /> What-If Simulator
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/reminders')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-[#002366] dark:text-zinc-100 border border-slate-200 dark:border-[#27272a] transition-colors"
                >
                  <AlarmClock size={14} /> Reminders
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="max-w-6xl mx-auto mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 text-gray-400 dark:text-zinc-500" size={20} />
            <input
              type="text"
              placeholder="Search documents..."
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-[#18181b] border border-gray-100 dark:border-[#27272a] rounded-2xl shadow-sm outline-none text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 focus:border-[#002366] dark:focus:border-[#2563eb] focus:ring-2 focus:ring-[#002366]/15 dark:focus:ring-[#2563eb]/25 transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {['All', ...categories].map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-5 py-3 rounded-2xl text-sm font-bold whitespace-nowrap transition-all ${
                  filterCategory === cat
                    ? 'bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white shadow-lg shadow-[#002366]/20 dark:shadow-[#2563eb]/20'
                    : 'bg-white dark:bg-[#18181b] text-gray-600 dark:text-zinc-300 border border-gray-100 dark:border-[#27272a] hover:bg-gray-50 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto">
        {filteredDocs.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-[#18181b] rounded-3xl border-2 border-dashed border-gray-200 dark:border-[#27272a]">
            <h3 className="text-gray-800 dark:text-zinc-200 font-bold text-lg">No documents found</h3>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredDocs.map((doc) => {
                const expiryInfo = getExpiryStatus(doc.expiryDate);

                return (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    whileHover={{ y: -5 }}
                    key={doc.id}
                    className="bg-white dark:bg-[#18181b] p-6 rounded-3xl border border-gray-100 dark:border-[#27272a] shadow-sm hover:shadow-xl transition-all group relative"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-blue-50 dark:bg-zinc-900 p-3 rounded-2xl text-blue-600 dark:text-zinc-100 border border-transparent dark:border-[#27272a]">
                        <FileText size={24} />
                      </div>

                      <div className="relative flex items-start justify-end h-10 w-32">
                        <span
                          className={`absolute top-0 right-0 text-[10px] font-black px-2.5 py-1 rounded-md uppercase tracking-widest transition-all duration-300 group-hover:opacity-0 group-hover:scale-90 pointer-events-none ${
                            doc.category === 'Sakshi Enterprises'
                              ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300'
                              : doc.category === 'Vehicle'
                              ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                              : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                          }`}
                        >
                          {doc.category || 'Personal'}
                        </span>

                        <div className="absolute top-0 right-0 flex gap-1.5 opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300">
                          {doc.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewUrl(doc.imageUrl || null)}
                              className="p-2 bg-blue-50 dark:bg-zinc-800 text-blue-600 dark:text-zinc-100 rounded-xl hover:bg-blue-600 hover:text-white dark:hover:bg-zinc-700"
                              title="View"
                            >
                              <Eye size={16} />
                            </button>
                          )}

                          {currentUser?.role !== 'VIEWER' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEditClick(doc)}
                                className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 rounded-xl hover:bg-amber-500 hover:text-white"
                                title="Edit"
                              >
                                <Edit3 size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDocToDelete(doc.id)}
                                className="p-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 rounded-xl hover:bg-red-500 hover:text-white"
                                title="Delete"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setShareDocId(doc.id);
                              setShareLink('');
                              setShareDuration('10m');
                            }}
                            className="p-2 bg-indigo-50 dark:bg-zinc-800 text-indigo-600 dark:text-zinc-100 rounded-xl hover:bg-indigo-600 hover:text-white dark:hover:bg-zinc-700"
                            title="Share Document"
                          >
                            <Share2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <h3 className="text-lg font-black text-gray-800 dark:text-zinc-100 mb-1 pr-4 truncate">
                      {doc.documentType}
                    </h3>
                    <p className="text-gray-500 dark:text-zinc-300 font-mono text-sm mb-5 tracking-widest bg-gray-50 dark:bg-zinc-900 inline-block px-3 py-1 rounded-lg border border-gray-100 dark:border-[#27272a]">
                      {maskNumber(doc.documentNumber)}
                    </p>

                    <div className="pt-4 border-t border-gray-100 dark:border-[#27272a] flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <expiryInfo.Icon size={16} className={expiryInfo.iconColor} />
                        <span className="text-gray-500 dark:text-zinc-400">
                          Expires: <strong className="text-gray-800 dark:text-zinc-100">{doc.expiryDate}</strong>
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-widest ${expiryInfo.bg} ${expiryInfo.color}`}
                      >
                        {expiryInfo.status}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4"
            onClick={() => setPreviewUrl(null)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              className="relative max-w-4xl w-full flex flex-col items-center"
            >
              <button
                type="button"
                className="absolute -top-14 right-0 text-white bg-white/10 p-2 rounded-full hover:bg-white/20"
                onClick={() => setPreviewUrl(null)}
              >
                <X size={32} />
              </button>
              {isPdfUrl(previewUrl) ? (
                <div
                  className="w-full bg-white dark:bg-[#18181b] rounded-3xl shadow-2xl border border-neutral-200 dark:border-[#27272a] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between px-5 py-3 border-b border-neutral-200 dark:border-[#27272a] bg-neutral-50 dark:bg-zinc-900">
                    <span className="text-sm font-bold text-neutral-900 dark:text-zinc-100">PDF Document Preview</span>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white transition-colors"
                    >
                      <ExternalLink size={14} /> Open / Download PDF
                    </a>
                  </div>
                  <iframe
                    src={previewUrl}
                    title="Document PDF Preview"
                    className="w-full h-[75vh] bg-white"
                  />
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt="Document"
                  className="max-h-[80vh] rounded-3xl shadow-2xl border-2 border-white/20 object-contain"
                  onClick={(e) => e.stopPropagation()}
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="bg-white dark:bg-[#18181b] border border-transparent dark:border-[#27272a] w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 relative"
            >
              <button
                type="button"
                onClick={closeModal}
                className="absolute right-6 top-6 p-2 text-gray-400 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full"
              >
                <X size={24} />
              </button>
              <div className="mb-6">
                <h2 className="text-2xl font-black tracking-tight text-[#002366] dark:text-white">
                  {editingDocId ? 'Edit Document' : 'Add New'}
                </h2>
              </div>

              <form onSubmit={handleSaveDocument} className="space-y-4">
                <div className="relative border-2 border-dashed border-gray-200 dark:border-[#27272a] rounded-2xl p-4 bg-gray-50 dark:bg-zinc-900 hover:border-blue-400 dark:hover:border-zinc-500 group overflow-hidden">
                  <input
                    type="file"
                    id="file-input"
                    className="hidden"
                    accept="image/*,.pdf"
                    onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                  />
                  <label htmlFor="file-input" className="flex flex-col items-center gap-1 cursor-pointer relative z-10">
                    {isScanning ? (
                      <Loader2 className="text-blue-500 dark:text-zinc-200 animate-spin" size={24} />
                    ) : (
                      <Upload className="text-gray-400 dark:text-zinc-400 group-hover:text-blue-500 dark:group-hover:text-zinc-200 transition-colors" size={24} />
                    )}
                    <span className="text-xs text-gray-500 dark:text-zinc-400 font-bold mt-1">
                      {isScanning
                        ? 'Scanning Document with AI...'
                        : selectedFile
                        ? selectedFile.name
                        : editingDocId
                        ? 'Upload New Photo (Optional)'
                        : 'Upload Photo (Auto-fills info)'}
                    </span>
                  </label>
                  {isScanning && (
                    <motion.div
                      animate={{ y: [0, 80, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className="absolute top-0 left-0 w-full h-1 bg-blue-400/50 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                    />
                  )}
                </div>

                <div className="relative">
                  <LayoutGrid className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                  <select
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] focus:border-[#002366] dark:focus:border-[#2563eb] rounded-2xl outline-none font-medium text-gray-700 dark:text-zinc-100"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="relative">
                  <Tag className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                  <input
                    type="text"
                    placeholder="e.g. PAN Card"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] focus:border-[#002366] dark:focus:border-[#2563eb] rounded-2xl outline-none text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    required
                  />
                </div>
                <div className="relative">
                  <Hash className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                  <input
                    type="text"
                    placeholder="Document Number"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] focus:border-[#002366] dark:focus:border-[#2563eb] rounded-2xl outline-none text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="relative">
                  <Calendar className="absolute left-4 top-4 text-gray-400 dark:text-zinc-500" size={18} />
                  <input
                    type="date"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-900 border border-transparent dark:border-[#27272a] focus:border-[#002366] dark:focus:border-[#2563eb] rounded-2xl outline-none text-gray-600 dark:text-zinc-100"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving || isScanning}
                  className={`w-full py-4 rounded-2xl font-black bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white mt-2 shadow-lg shadow-[#002366]/20 dark:shadow-[#2563eb]/20 transition-all active:scale-95 ${
                    isSaving || isScanning ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {isSaving ? 'Saving...' : editingDocId ? 'Update Document' : 'Save to Vault'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {docToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-[#18181b] border border-transparent dark:border-[#27272a] p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-100 dark:bg-red-950/60 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-black text-gray-800 dark:text-zinc-100 mb-2">Delete Document?</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 font-medium mb-6">
                Are you sure you want to delete this? This action cannot be undone.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDocToDelete(null)}
                  className="flex-1 py-3 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-200 font-bold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-lg"
                >
                  Yes, Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shareDocId && (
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
                onClick={() => setShareDocId(null)}
                className="absolute right-6 top-6 p-2 text-gray-400 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X size={24} />
              </button>

              <div className="w-16 h-16 bg-indigo-50 dark:bg-zinc-900 text-indigo-600 dark:text-zinc-100 border border-transparent dark:border-[#27272a] rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <Share2 size={32} />
              </div>
              <h3 className="text-2xl font-black text-gray-800 dark:text-zinc-100 mb-2">Share Securely</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 font-medium mb-6">
                Create a temporary viewing link. No login required for the recipient.
              </p>

              {!shareLink ? (
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest mb-2">
                      Link Expires In
                    </label>

                    <div className="relative">
                      <select
                        value={shareDuration}
                        onChange={(e) => setShareDuration(e.target.value)}
                        className="w-full px-5 py-4 pr-12 bg-gray-50 dark:bg-zinc-900 rounded-2xl outline-none font-bold text-gray-700 dark:text-zinc-100 border-2 border-gray-100 dark:border-[#27272a] focus:border-indigo-500 dark:focus:border-zinc-500 focus:bg-white dark:focus:bg-zinc-900 transition-all appearance-none cursor-pointer"
                      >
                        <option value="10m">10 Minutes (Recommended)</option>
                        <option value="30m">30 Minutes</option>
                        <option value="1h">1 Hour</option>
                        <option value="always">Never Expires</option>
                      </select>
                      <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-gray-400 dark:text-zinc-500">
                        <ChevronDown size={20} />
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateShareLink}
                    disabled={isGeneratingLink}
                    className="w-full py-4 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white font-black rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isGeneratingLink ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : (
                      <>
                        <Share2 size={20} /> Generate Link
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="p-4 bg-green-50 dark:bg-emerald-950/40 border border-green-100 dark:border-emerald-900/60 rounded-2xl">
                    <p className="text-xs text-green-700 dark:text-emerald-300 font-bold mb-1 flex items-center gap-1">
                      <ShieldCheck size={14} /> Secure link is ready!
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="text"
                        readOnly
                        value={shareLink}
                        className="flex-1 bg-white dark:bg-zinc-900 px-3 py-2 rounded-xl text-sm text-gray-700 dark:text-zinc-100 border border-green-200 dark:border-[#27272a] outline-none font-medium truncate select-all"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="w-full py-4 bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white font-black rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Copy size={20} /> Copy Link
                  </button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
