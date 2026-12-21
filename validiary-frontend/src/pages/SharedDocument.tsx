import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import { ShieldCheck, FileText, Hash, Calendar, AlertCircle, Loader2, EyeOff, ExternalLink } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import { isPdfUrl } from '../utils/media';
import { motion } from 'framer-motion';

interface SharedDoc {
  documentType: string;
  documentNumber: string;
  expiryDate: string;
  imageUrl?: string;
  category?: string;
}

const SharedDocument: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [document, setDocument] = useState<SharedDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSharedDoc = async () => {
      try {
        const response = await api.get(`/user/public/shared/${token}`);
        setDocument(response.data);
      } catch (err: any) {
        if (err.response && err.response.status === 403) {
          setError('This secure link has expired. Please request a new link.');
        } else {
          setError('Invalid or broken link.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSharedDoc();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] flex flex-col items-center justify-center p-6 transition-colors">
        <Loader2 className="animate-spin text-blue-600 dark:text-zinc-200 mb-4" size={40} />
        <h2 className="text-xl font-bold text-gray-700 dark:text-zinc-200">Accessing Secure Vault...</h2>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] flex flex-col items-center justify-center p-6 text-center transition-colors relative">
        <div className="fixed top-5 right-5">
          <ThemeToggle />
        </div>
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white dark:bg-[#18181b] p-10 rounded-[2.5rem] shadow-xl max-w-md w-full border border-gray-100 dark:border-[#27272a]"
        >
          <div className="w-20 h-20 bg-red-50 dark:bg-red-950/50 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={40} />
          </div>
          <h2 className="text-2xl font-black text-gray-800 dark:text-zinc-100 mb-2">Access Denied</h2>
          <p className="text-gray-500 dark:text-zinc-400 font-medium mb-8">{error}</p>
          <div className="flex items-center justify-center gap-2 text-sm text-gray-400 dark:text-zinc-500 font-bold tracking-widest uppercase">
            <Logo width={20} height={20} className="grayscale opacity-50" />
            Protected by Validiary
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#09090b] text-neutral-950 dark:text-zinc-100 flex flex-col items-center py-12 px-4 sm:px-6 font-sans transition-colors relative">
      <div className="fixed top-5 right-5">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-3 mb-8"
      >
        <Logo width={40} height={40} className="drop-shadow-md" />
        <h1 className="text-3xl font-black tracking-tight text-[#002366] dark:text-white">Validiary</h1>
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white dark:bg-[#18181b] max-w-2xl w-full rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-[#27272a] overflow-hidden"
      >
        <div className="bg-green-500 dark:bg-emerald-950/80 border-b border-transparent dark:border-emerald-900/60 p-4 flex items-center justify-center gap-2 text-white dark:text-emerald-200 font-bold tracking-wide shadow-inner">
          <ShieldCheck size={20} /> Secure View Enabled (Read-Only)
        </div>

        <div className="p-8">
          <div className="flex justify-between items-start mb-8">
            <div>
              <span className="text-xs font-black px-3 py-1 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 rounded-md uppercase tracking-widest mb-3 inline-block">
                {document.category || 'Personal'}
              </span>
              <h2 className="text-3xl font-black text-gray-800 dark:text-zinc-100">{document.documentType}</h2>
            </div>
            <div className="bg-blue-50 dark:bg-zinc-900 p-4 rounded-2xl text-blue-600 dark:text-zinc-100 border border-transparent dark:border-[#27272a]">
              <FileText size={32} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-gray-50 dark:bg-zinc-900 p-5 rounded-2xl border border-gray-100 dark:border-[#27272a]">
              <div className="flex items-center gap-2 text-gray-400 dark:text-zinc-400 mb-1">
                <Hash size={16} /> <span className="text-xs font-bold uppercase tracking-widest">Document Number</span>
              </div>
              <p className="text-xl font-mono font-bold text-gray-800 dark:text-zinc-100">{document.documentNumber}</p>
            </div>
            <div className="bg-gray-50 dark:bg-zinc-900 p-5 rounded-2xl border border-gray-100 dark:border-[#27272a]">
              <div className="flex items-center gap-2 text-gray-400 dark:text-zinc-400 mb-1">
                <Calendar size={16} /> <span className="text-xs font-bold uppercase tracking-widest">Expiry Date</span>
              </div>
              <p className="text-xl font-bold text-gray-800 dark:text-zinc-100">{document.expiryDate}</p>
            </div>
          </div>

          {document.imageUrl ? (
            isPdfUrl(document.imageUrl) ? (
              <div className="mt-8 rounded-3xl overflow-hidden border-2 border-gray-100 dark:border-[#27272a] shadow-md bg-white dark:bg-zinc-900">
                <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-[#27272a] bg-gray-50 dark:bg-zinc-900">
                  <span className="text-sm font-bold text-gray-800 dark:text-zinc-100">PDF Document</span>
                  <a
                    href={document.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#002366] hover:bg-[#001a4d] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8] text-white transition-colors"
                  >
                    <ExternalLink size={14} /> Open / Download PDF
                  </a>
                </div>
                <iframe
                  src={document.imageUrl}
                  title={document.documentType}
                  className="w-full h-[65vh] bg-white"
                />
              </div>
            ) : (
              <div className="mt-8 rounded-3xl overflow-hidden border-4 border-gray-50 dark:border-[#27272a] shadow-md">
                <img src={document.imageUrl} alt={document.documentType} className="w-full object-contain max-h-[60vh]" />
              </div>
            )
          ) : (
            <div className="mt-8 bg-gray-50 dark:bg-zinc-900 rounded-3xl border-2 border-dashed border-gray-200 dark:border-[#27272a] p-12 flex flex-col items-center justify-center text-gray-400 dark:text-zinc-500">
              <EyeOff size={48} className="mb-4 opacity-50" />
              <p className="font-bold text-sm uppercase tracking-widest">No Image Provided</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default SharedDocument;
