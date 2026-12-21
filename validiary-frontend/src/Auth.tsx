import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from './api/axiosInstance';
import { Lock, Mail, UserPlus, LogIn, User } from 'lucide-react';
import toast from 'react-hot-toast'; // ✅ Naya import for smooth notifications
import Logo from './components/Logo'; // ✅ Aapka naya custom Logo!

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Loading toast start karna taaki user ko wait feel na ho
    const loadingToast = toast.loading(isLogin ? "Verifying..." : "Creating Account...");
    
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const payload = isLogin ? { email, password } : { fullName: name, email, password };

    try {
      const response = await api.post(endpoint, payload);
      
      if (isLogin) {
        const token = response.data.token || response.data;
        
        // Agar backend error message ko 200 OK mein bhej raha hai
        if (typeof token === 'string' && token.includes("Error")) {
           toast.error(token, { id: loadingToast }); // ✅ Error aane par loader hatakar error toast
           return;
        }
        
        if (token) {
            localStorage.setItem('token', token);
            toast.success("Welcome to Validiary", { id: loadingToast }); // ✅ Success toast
            navigate('/dashboard');
        } else {
            toast.error("Token nahi mila backend se!", { id: loadingToast });
        }
      } else {
        toast.success("Account Created Successfully! Now please Login.", { id: loadingToast });
        setIsLogin(true); 
        setPassword(''); 
      }
    } catch (error: any) {
      console.error("Auth Error:", error);
      toast.error(error.response?.data?.error || error.response?.data || "Connection Error!", { id: loadingToast });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f3f4f6] p-4">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-gray-100">
        <div className="flex flex-col items-center mb-8">
          {/* ✅ PURANE SHIELD ICON KI JAGAH AAPKA ASLI LOGO */}
          <div className="mb-4 drop-shadow-md">
            <Logo width={64} height={64} />
          </div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: '#002366' }}>Validiary</h1>
          <p className="text-gray-500 font-bold mt-1 tracking-widest uppercase text-xs">
            {isLogin ? 'Secure Login' : 'Create Account'}
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="relative">
              <User className="absolute left-4 top-4 text-gray-400" size={18} />
              <input 
                type="text" placeholder="Full Name" 
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-transparent rounded-2xl focus:border-blue-200 focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all outline-none font-medium text-gray-700"
                value={name} onChange={(e) => setName(e.target.value)} required
              />
            </div>
          )}
          <div className="relative">
            <Mail className="absolute left-4 top-4 text-gray-400" size={18} />
            <input 
              type="email" placeholder="Email Address" 
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-transparent rounded-2xl focus:border-blue-200 focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all outline-none font-medium text-gray-700"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-4 text-gray-400" size={18} />
            <input 
              type="password" placeholder="Password" 
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-transparent rounded-2xl focus:border-blue-200 focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all outline-none font-medium text-gray-700"
              value={password} onChange={(e) => setPassword(e.target.value)} required
            />
          </div>

          <button 
            type="submit" 
            className="w-full text-white py-4 rounded-2xl font-black shadow-xl hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-2"
            style={{ backgroundColor: '#002366', boxShadow: '0 10px 15px -3px rgba(0, 35, 102, 0.25)' }}
          >
            {isLogin ? <><LogIn size={20}/> Login to Vault</> : <><UserPlus size={20}/> Create Vault</>}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-gray-100 pt-6">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-gray-500 font-bold hover:text-gray-800 transition-colors text-sm"
          >
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <span style={{ color: '#002366' }}>{isLogin ? "Register here" : "Login here"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;