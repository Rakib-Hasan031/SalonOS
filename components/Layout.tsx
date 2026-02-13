
import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { HomeIcon, UsersIcon, ChartBarIcon, ClipboardListIcon, DeviceMobileIcon, CogIcon, BriefcaseIcon, CutIcon, WalletIcon, TableIcon, AdjustmentsIcon } from './icons';
import { useStore } from '../services/mockStore';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { shopSettings, auth, logout, staff } = useStore();

  // If in Simulator mode, render full screen without sidebar
  if (location.pathname === '/simulator') {
    return <>{children}</>;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Define All Menu Items
  const allNavItems = [
    { to: '/', icon: HomeIcon, label: 'Command Center', roles: ['OWNER', 'STAFF'] },
    { to: '/transactions', icon: TableIcon, label: 'Transaction Logs', roles: ['OWNER'] },
    { to: '/staff', icon: WalletIcon, label: 'Payroll & Analytics', roles: ['OWNER', 'STAFF'] },
    { to: '/team', icon: UsersIcon, label: 'Staff Onboarding', roles: ['OWNER'] }, 
    { to: '/simulator', icon: CutIcon, label: 'Live Operations', roles: ['OWNER', 'STAFF'] },
    { to: '/inventory', icon: ClipboardListIcon, label: 'Stock & Theft', roles: ['OWNER', 'STAFF'] },
    { to: '/analytics', icon: ChartBarIcon, label: 'Reports', roles: ['OWNER'] },
    { to: '/services', icon: CogIcon, label: 'Service Menu', roles: ['OWNER', 'STAFF'] },
    { to: '/settings', icon: AdjustmentsIcon, label: 'Settings', roles: ['OWNER'] },
  ];

  // Filter based on Role
  const navItems = allNavItems.filter(item => 
    auth.userRole && item.roles.includes(auth.userRole)
  );

  // Online Staff Logic (Excluding current user if staff)
  const onlineStaff = staff.filter(s => 
    s.isClockedIn && (auth.userRole === 'OWNER' || s.id !== auth.currentUser?.id)
  );

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden text-slate-800 font-sans">
      {/* Sidebar - Restored Dark Theme */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shadow-lg z-10 transition-all duration-300">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-inner overflow-hidden flex-shrink-0">
             {shopSettings.shopLogoUrl ? (
                 <img src={shopSettings.shopLogoUrl} alt="Logo" className="w-full h-full object-cover" />
             ) : (
                 "N"
             )}
          </div>
          <div className="overflow-hidden">
            <h1 className="font-bold text-lg tracking-tight text-white truncate" title={shopSettings.shopName}>{shopSettings.shopName}</h1>
            <p className="text-xs text-slate-400">Dhaka Edition v1.0</p>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
           <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer" onClick={handleLogout} title="Click to Logout">
                <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-white overflow-hidden">
                    {auth.currentUser ? (
                      <img src={auth.currentUser.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-white">
                      {auth.userRole === 'OWNER' ? 'Owner Account' : auth.currentUser?.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                      {auth.userRole === 'OWNER' ? 'Gulshan Branch' : 'Log Out'}
                      {auth.userRole === 'STAFF' && <span className="text-[9px] text-red-300">→</span>}
                    </p>
                </div>
            </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
        {/* Header Bar for Staff View - "Team Status" */}
        {auth.userRole === 'STAFF' && (
          <header className="bg-white border-b border-slate-200 px-8 py-3 flex justify-end items-center gap-4">
             <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Team Status</span>
             <div className="flex -space-x-2">
                {onlineStaff.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">No one else is online.</span>
                ) : (
                  onlineStaff.map(s => (
                    <div key={s.id} className="relative group cursor-pointer" title={`${s.name} is online`}>
                       <img src={s.avatarUrl} className="w-8 h-8 rounded-full border-2 border-white object-cover" alt={s.name} />
                       <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
                    </div>
                  ))
                )}
             </div>
          </header>
        )}

        <div className="p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
