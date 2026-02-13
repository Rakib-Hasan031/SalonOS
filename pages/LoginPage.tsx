
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../services/mockStore';
import { BriefcaseIcon, UsersIcon } from '../components/icons';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, shopSettings } = useStore();
  
  const [role, setRole] = useState<'OWNER' | 'STAFF' | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState(''); // Mock password, not verified deeply
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!role) return;

    const success = login(role, identifier);
    if (success) {
      navigate('/');
    } else {
      setError('Invalid credentials. For Owner use "admin", for Staff use a valid phone number (e.g. 01711000000).');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-blue-600 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
      
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative z-10">
        <div className="p-8 text-center border-b border-gray-100">
           {shopSettings.shopLogoUrl ? (
               <img src={shopSettings.shopLogoUrl} alt="Logo" className="w-16 h-16 object-cover mx-auto mb-4 rounded-lg shadow-sm" />
           ) : (
               <div className="w-16 h-16 bg-slate-900 text-white rounded-lg flex items-center justify-center text-2xl font-bold mx-auto mb-4">N</div>
           )}
           <h1 className="text-2xl font-bold text-slate-900">Welcome to {shopSettings.shopName}</h1>
           <p className="text-slate-500 text-sm mt-1">Please identify yourself to continue.</p>
        </div>

        <div className="p-8">
          {!role ? (
            // ROLE SELECTION
            <div className="space-y-4">
               <button 
                 onClick={() => setRole('OWNER')}
                 className="w-full p-6 border-2 border-slate-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all group flex items-center gap-4 text-left"
               >
                  <div className="w-12 h-12 rounded-full bg-slate-100 group-hover:bg-blue-200 flex items-center justify-center text-slate-600 group-hover:text-blue-700 transition-colors">
                      <BriefcaseIcon className="w-6 h-6" />
                  </div>
                  <div>
                      <h3 className="font-bold text-lg text-slate-800">I am an Owner</h3>
                      <p className="text-xs text-slate-500">Access Admin Dashboard, Reports & Settings.</p>
                  </div>
               </button>

               <button 
                 onClick={() => setRole('STAFF')}
                 className="w-full p-6 border-2 border-slate-200 rounded-xl hover:border-green-600 hover:bg-green-50 transition-all group flex items-center gap-4 text-left"
               >
                  <div className="w-12 h-12 rounded-full bg-slate-100 group-hover:bg-green-200 flex items-center justify-center text-slate-600 group-hover:text-green-700 transition-colors">
                      <UsersIcon className="w-6 h-6" />
                  </div>
                  <div>
                      <h3 className="font-bold text-lg text-slate-800">I am a Staff</h3>
                      <p className="text-xs text-slate-500">Access Terminal, My Payroll & Services.</p>
                  </div>
               </button>
            </div>
          ) : (
            // LOGIN FORM
            <form onSubmit={handleLogin} className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-300">
               <div className="flex items-center gap-2 mb-6 cursor-pointer text-slate-500 hover:text-slate-800" onClick={() => { setRole(null); setError(''); }}>
                   <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                   <span className="text-sm font-bold">Back to Role Selection</span>
               </div>

               <div>
                   <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                       {role === 'OWNER' ? 'Email or Username' : 'Phone Number'}
                   </label>
                   <input 
                     type="text" 
                     required
                     autoFocus
                     className="w-full border border-slate-300 rounded-lg px-4 py-3 text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                     placeholder={role === 'OWNER' ? 'admin' : '017...'}
                     value={identifier}
                     onChange={e => setIdentifier(e.target.value)}
                   />
               </div>

               <div>
                   <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Password</label>
                   <input 
                     type="password" 
                     required
                     className="w-full border border-slate-300 rounded-lg px-4 py-3 text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                     placeholder="••••••••"
                     value={password}
                     onChange={e => setPassword(e.target.value)}
                   />
               </div>

               {error && (
                   <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100 flex items-start gap-2">
                       <span className="font-bold">Error:</span> {error}
                   </div>
               )}

               <button type="submit" className="w-full bg-slate-900 text-white font-bold py-3.5 rounded-xl hover:bg-slate-800 shadow-lg hover:shadow-xl transition-all">
                   Login as {role === 'OWNER' ? 'Owner' : 'Staff'}
               </button>
            </form>
          )}
        </div>
        
        <div className="bg-slate-50 p-4 text-center text-[10px] text-slate-400 border-t border-slate-100">
            Powered by Naapit OS • Dhaka Edition
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
