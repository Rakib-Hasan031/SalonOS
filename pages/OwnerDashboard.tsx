
import React, { useState, useEffect } from 'react';
import { useStore } from '../services/mockStore';
import { ExclamationIcon, ChartBarIcon, CutIcon, WalletIcon, ClipboardListIcon } from '../components/icons';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';

const OwnerDashboard: React.FC = () => {
  const { staff, transactions, inventory, approveTransaction, rejectTransaction, services, shopSettings, auth } = useStore();
  const currency = shopSettings.currency;
  const navigate = useNavigate();
  
  // -- Filter State --
  const [dateRange, setDateRange] = useState({
      start: new Date().toISOString().split('T')[0], // Today
      end: new Date().toISOString().split('T')[0]
  });
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('ALL');
  
  // -- Modal State --
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);

  // -- Low Stock Alert Effect --
  const criticalItems = inventory.filter(i => (i.totalStock - i.loggedConsumption) < (i.lowStockThreshold || 5));
  useEffect(() => {
    if (criticalItems.length > 0 && auth.userRole === 'OWNER') {
        // Simulating Push Notification
        console.log(`[FCM SIMULATION] Warning: ${criticalItems.length} items are low on stock!`);
    }
  }, [criticalItems.length, auth.userRole]);

  // -- Filtering Logic --
  const filterTransactions = (txs: typeof transactions) => {
    return txs.filter(t => {
        const txDate = t.timestamp.split('T')[0];
        const inDateRange = txDate >= dateRange.start && txDate <= dateRange.end;
        
        // Handle Multi-service filtering
        // If filter is ALL, return true.
        // If filter is specific, check if the transaction contains that service.
        const matchesService = selectedServiceFilter === 'ALL' 
            ? true 
            : t.services.some(s => s.name === selectedServiceFilter);

        return inDateRange && matchesService;
    });
  };

  const filteredTransactions = filterTransactions(transactions);
  const approvedTransactions = filteredTransactions.filter(t => t.status === 'APPROVED');
  const pendingTransactions = transactions.filter(t => t.status === 'PENDING'); 
  
  // KPI Logic
  const totalRevenue = approvedTransactions.reduce((acc, t) => acc + t.amount, 0);
  const activeStaffCount = staff.filter(s => s.isClockedIn).length;

  // Service Counts (Today/Filtered)
  const serviceCounts = services.map(srv => {
      const count = approvedTransactions.reduce((acc, t) => {
          return acc + (t.services.some(s => s.id === srv.id) ? 1 : 0);
      }, 0);
      return { name: srv.name, count, icon: srv.icon };
  });

  // Chart Data Preparation (Group by Hour if 1 day, by Day if multiple)
  const isSingleDay = dateRange.start === dateRange.end;
  const chartData = React.useMemo(() => {
    const dataMap: Record<string, number> = {};
    
    // Initialize buckets
    if (isSingleDay) {
        for(let i=9; i<=21; i++) dataMap[`${i}:00`] = 0;
    }

    approvedTransactions.forEach(t => {
        const date = new Date(t.timestamp);
        const key = isSingleDay 
            ? `${date.getHours()}:00` 
            : date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
        
        dataMap[key] = (dataMap[key] || 0) + t.amount;
    });

    return Object.keys(dataMap).map(key => ({ name: key, revenue: dataMap[key] }));
  }, [approvedTransactions, isSingleDay]);


  // ----------------------------------------------------------------------
  // VIEW: STAFF PERSONALIZED DASHBOARD
  // ----------------------------------------------------------------------
  if (auth.userRole === 'STAFF' && auth.currentUser) {
    const myId = auth.currentUser.id;
    // Calculate Today's Stats for current Staff
    const today = new Date().toISOString().split('T')[0];
    const myTodayTxs = transactions.filter(t => t.staffId === myId && t.timestamp.startsWith(today));
    
    const myWorkingAmount = myTodayTxs.reduce((acc, t) => acc + t.originalAmount, 0); // List price
    const myReceived = myTodayTxs.filter(t => t.status === 'APPROVED').reduce((acc, t) => acc + t.amount, 0);
    const myDue = myTodayTxs.filter(t => t.status === 'PENDING').reduce((acc, t) => acc + t.amount, 0);

    // My Service Volume
    const myServiceCounts = services.map(srv => {
        const count = myTodayTxs.reduce((acc, t) => {
            return acc + (t.services.some(s => s.id === srv.id) ? 1 : 0);
        }, 0);
        return { name: srv.name, count, icon: srv.icon };
    });

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Welcome, {auth.currentUser.name.split(' ')[0]}!</h1>
                    <p className="text-slate-500">Ready to start your shift?</p>
                </div>
                <button 
                    onClick={() => navigate('/simulator')}
                    className="bg-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-blue-700 hover:shadow-blue-200 transition-all flex items-center gap-2"
                >
                    <CutIcon className="w-6 h-6" />
                    Start New Service
                </button>
            </div>

            {/* Earnings Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <p className="text-slate-400 text-xs uppercase font-bold tracking-wider">Today's Working Amount</p>
                        <p className="text-3xl font-bold mt-2">{currency}{myWorkingAmount}</p>
                        <p className="text-xs text-slate-500 mt-1">Total value of services performed</p>
                    </div>
                    <div className="absolute right-0 bottom-0 p-4 opacity-10">
                        <WalletIcon className="w-24 h-24" />
                    </div>
                </div>

                <div className="bg-green-600 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <p className="text-green-200 text-xs uppercase font-bold tracking-wider">Cash Received / Approved</p>
                        <p className="text-3xl font-bold mt-2">{currency}{myReceived}</p>
                        <p className="text-xs text-green-200 mt-1">Safe in till</p>
                    </div>
                </div>

                <div className="bg-orange-500 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <p className="text-orange-200 text-xs uppercase font-bold tracking-wider">Pending / Due</p>
                        <p className="text-3xl font-bold mt-2">{currency}{myDue}</p>
                        <p className="text-xs text-orange-200 mt-1">Waiting for owner approval</p>
                    </div>
                </div>
            </div>

            {/* Service Volume (Like Ref Image) */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide mb-4">Your Service Volume (Today)</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {myServiceCounts.map(sc => (
                        <div key={sc.name} className="flex items-center gap-3 p-4 border border-slate-100 rounded-lg bg-slate-50">
                            <span className="text-2xl">{sc.icon}</span>
                            <div>
                                <span className="block text-xl font-bold text-slate-800">{sc.count}</span>
                                <span className="text-xs text-slate-500">{sc.name}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
  }

  // ----------------------------------------------------------------------
  // VIEW: OWNER FULL DASHBOARD
  // ----------------------------------------------------------------------
  return (
    <div className="space-y-6 relative">
      
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-8 border-b border-gray-200 pb-6">
        <div>
            <div className="flex items-center gap-3">
                <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Command Center</h2>
                {criticalItems.length > 0 && (
                    <div className="animate-bounce bg-red-100 border border-red-200 text-red-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer" title="Check Stock & Theft Page">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                        {criticalItems.length} Low Stock Items
                    </div>
                )}
            </div>
            <p className="text-slate-500 mt-1">Real-time salon operations & analytics.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
            {/* Date Picker */}
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-300 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">Range</span>
                <input 
                    type="date" 
                    value={dateRange.start}
                    onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                    className="text-sm font-medium text-slate-700 outline-none"
                />
                <span className="text-slate-400">-</span>
                <input 
                    type="date" 
                    value={dateRange.end}
                    onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                    className="text-sm font-medium text-slate-700 outline-none"
                />
            </div>

            {/* Service Filter */}
            <select 
                value={selectedServiceFilter}
                onChange={(e) => setSelectedServiceFilter(e.target.value)}
                className="bg-white px-4 py-2 rounded-lg border border-slate-300 shadow-sm text-sm font-medium text-slate-700 outline-none"
            >
                <option value="ALL">All Services</option>
                {services.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {/* Tile 1: Pending Approvals (Moved to Top) */}
            <div 
                onClick={() => setIsApprovalModalOpen(true)}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow hover:shadow-md transition-all cursor-pointer group hover:border-blue-300 relative overflow-hidden"
            >
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold uppercase text-slate-500 tracking-wider group-hover:text-blue-600 transition-colors">Pending Approvals</span>
                    <span className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-bold">Action Req</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2 flex items-center gap-2">
                    {pendingTransactions.length}
                    {pendingTransactions.length > 0 && <span className="flex h-3 w-3 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
                    </span>}
                </div>
                <p className="text-xs text-slate-400 mt-1 group-hover:text-blue-500 group-hover:underline">Click to review queue</p>
                {/* Visual Indicator for Priority */}
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-orange-500"></div>
            </div>

            {/* Tile 2: Revenue */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold uppercase text-slate-500 tracking-wider">Revenue</span>
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-bold">+12%</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2">{currency}{totalRevenue.toLocaleString()}</div>
                <p className="text-xs text-slate-400 mt-1">In selected period</p>
            </div>
            
            {/* Tile 3: Active Staff */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold uppercase text-slate-500 tracking-wider">Active Staff</span>
                    <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-bold">{activeStaffCount}/{staff.length}</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 mt-2">{activeStaffCount} Online</div>
                <p className="text-xs text-slate-400 mt-1">Digital Hazira Active</p>
            </div>

            {/* Tile 4: Service Volume */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow flex flex-col justify-center gap-2">
               <span className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-1">Service Volume</span>
               <div className="grid grid-cols-2 gap-2">
                  {serviceCounts.slice(0,4).map(sc => (
                      <div key={sc.name} className="flex items-center gap-2 bg-slate-50 p-2 rounded border border-slate-100">
                          <span className="text-lg">{sc.icon}</span>
                          <div>
                              <div className="text-sm font-bold text-slate-800">{sc.count}</div>
                              <div className="text-[10px] text-slate-500 leading-none">{sc.name}</div>
                          </div>
                      </div>
                  ))}
               </div>
            </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Main Chart (Area Chart) */}
         <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow">
            <h3 className="font-bold text-lg mb-6 text-slate-800">Revenue Flow (Real-Time)</h3>
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                        <Tooltip 
                            cursor={{fill: '#f1f5f9'}}
                            contentStyle={{ border: 'none', borderRadius: '8px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="revenue" 
                            stroke="#0284c7" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorRevenue)" 
                            activeDot={{r: 6, strokeWidth: 0}}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
         </div>

         {/* Live Feed */}
         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow flex flex-col h-[450px]">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-slate-800">Live Service Feed</h3>
                <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
             </div>
             
             <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                {[...filteredTransactions].reverse().map(t => { 
                    const s = staff.find(st => st.id === t.staffId);
                    return (
                        <div key={t.id} className="flex gap-4 text-sm border-b border-slate-100 pb-4 last:border-0">
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 text-xl">
                                ✂️
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between">
                                    <p className="font-semibold text-slate-800">
                                        {t.services.length > 1 ? 'Multiple Services' : t.services[0]?.name}
                                        <span className="text-slate-400 font-normal block text-xs">by {s?.name}</span>
                                    </p>
                                    <span className="font-bold text-slate-800">{currency}{t.amount}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                    <span>{new Date(t.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                    <span>•</span>
                                    <span className={`font-semibold ${t.paymentMethod === 'CASH' ? 'text-green-600' : 'text-pink-600'}`}>{t.paymentMethod}</span>
                                    {t.status === 'APPROVED' && <span className="text-green-600 ml-auto">✓ Verified</span>}
                                </div>
                            </div>
                        </div>
                    );
                })}
                {filteredTransactions.length === 0 && (
                    <div className="text-center text-slate-400 py-10">No activity yet.</div>
                )}
             </div>
         </div>
      </div>

      {/* --- APPROVAL MODAL --- */}
      {isApprovalModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                      <div>
                          <h3 className="text-xl font-bold text-slate-900">Pending Approvals</h3>
                          <p className="text-sm text-slate-500">Review staff submissions before syncing.</p>
                      </div>
                      <button onClick={() => setIsApprovalModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                  </div>
                  
                  <div className="overflow-y-auto flex-1 p-6 space-y-4 bg-slate-50">
                      {pendingTransactions.length === 0 ? (
                          <div className="text-center py-10 text-slate-400">
                              <p>All caught up! No pending transactions.</p>
                          </div>
                      ) : (
                          pendingTransactions.map(t => {
                              const s = staff.find(st => st.id === t.staffId);
                              return (
                                  <div key={t.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 justify-between items-center">
                                      <div className="flex gap-4 items-center w-full md:w-auto">
                                          <img src={s?.avatarUrl} className="w-12 h-12 rounded-full border border-slate-100" />
                                          <div>
                                              <p className="font-bold text-slate-800">{s?.name}</p>
                                              <div className="text-sm text-slate-600">
                                                {t.services.map(srv => srv.name).join(', ')}
                                              </div>
                                              <p className="text-xs text-slate-400">{new Date(t.timestamp).toLocaleTimeString()} • {t.paymentMethod}</p>
                                          </div>
                                      </div>
                                      
                                      <div className="flex items-center gap-4 w-full md:w-auto justify-end">
                                          <div className="text-right mr-2">
                                              <p className="text-2xl font-bold text-slate-800">{currency}{t.amount}</p>
                                              {t.amount !== t.originalAmount && <p className="text-xs text-orange-500">List Price: {t.originalAmount}</p>}
                                          </div>
                                          <div className="flex gap-2">
                                              <button 
                                                onClick={() => rejectTransaction(t.id)}
                                                className="px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-sm font-bold"
                                              >
                                                  Reject
                                              </button>
                                              <button 
                                                onClick={() => approveTransaction(t.id)}
                                                className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 text-sm font-bold shadow-sm"
                                              >
                                                  Approve
                                              </button>
                                          </div>
                                      </div>
                                  </div>
                              );
                          })
                      )}
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default OwnerDashboard;
