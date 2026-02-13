
import React, { useState, useMemo } from 'react';
import { useStore } from '../services/mockStore';
import { calculatePayroll, getStaffBadges, calculateRetention } from '../services/logic';
import { ChartBarIcon, UsersIcon, CogIcon } from '../components/icons';
import { Staff } from '../types';

const StaffAnalytics: React.FC = () => {
  const { staff, transactions, updateStaff, payStaff, shopSettings, auth } = useStore();
  const currency = shopSettings.currency;
  
  // State for Filters
  const [dateRange, setDateRange] = useState({
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });

  // State for Modals
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'documents' | 'salary'>('profile');
  const [payoutStaff, setPayoutStaff] = useState<Staff | null>(null);
  
  // Payout Simulation State
  const [simPayoutAmount, setSimPayoutAmount] = useState('');
  const [simPayoutMethod, setSimPayoutMethod] = useState('bKash');

  // Edit Profile State
  const [editForm, setEditForm] = useState<Partial<Staff>>({});

  // Document Upload Mock State
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [nidPreview, setNidPreview] = useState<string | null>(null);

  // --- Helper: Get Stats for Range ---
  const getStaffStatsInRange = (staffId: string) => {
      const txs = transactions.filter(t => {
          const d = t.timestamp.split('T')[0];
          return t.staffId === staffId && t.status === 'APPROVED' && d >= dateRange.start && d <= dateRange.end;
      });

      const totalRevenue = txs.reduce((acc, t) => acc + t.amount, 0);
      
      // Breakdown by Service
      const serviceMap: Record<string, {count: number, amount: number}> = {};
      txs.forEach(t => {
          if (t.services.length === 1) {
              const sName = t.services[0].name;
              if (!serviceMap[sName]) serviceMap[sName] = { count: 0, amount: 0 };
              serviceMap[sName].count += 1;
              serviceMap[sName].amount += t.amount;
          } else {
              const sName = 'Multi-Service';
              if (!serviceMap[sName]) serviceMap[sName] = { count: 0, amount: 0 };
              serviceMap[sName].count += 1;
              serviceMap[sName].amount += t.amount;
          }
      });
      
      return { totalRevenue, serviceMap, txCount: txs.length };
  };

  // --- Handlers ---
  const openEditModal = (s: Staff) => {
      setEditingStaff(s);
      setEditForm({
          name: s.name,
          role: s.role,
          phone: s.phone,
          baseSalary: s.baseSalary,
          commissionRate: s.commissionRate,
          dailyRate: s.dailyRate,
          nidNumber: s.nidNumber
      });
      setAvatarPreview(s.avatarUrl);
      setNidPreview(s.nidUrl || null);
      setActiveTab('profile');
  };

  const saveStaffUpdates = () => {
      if (editingStaff) {
          updateStaff(editingStaff.id, {
              ...editForm,
              avatarUrl: avatarPreview || editingStaff.avatarUrl,
              nidUrl: nidPreview || undefined
          });
          setEditingStaff(null);
      }
  };

  const handleSimulatePayout = () => {
      if (!payoutStaff || !simPayoutAmount) return;
      const amount = parseFloat(simPayoutAmount);
      payStaff(payoutStaff.id, amount);
      alert(`Paid ${currency}${amount} to ${payoutStaff.name} via ${simPayoutMethod}. \n\nDue amount updated.`);
      setPayoutStaff(null);
      setSimPayoutAmount('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'nid') => {
      if (e.target.files && e.target.files[0]) {
          const url = URL.createObjectURL(e.target.files[0]);
          if (type === 'avatar') setAvatarPreview(url);
          else setNidPreview(url);
      }
  };

  // --- RBAC Filter ---
  // If user is Staff, only show their own card. If Owner, show all.
  const displayedStaff = auth.userRole === 'STAFF' && auth.currentUser 
    ? staff.filter(s => s.id === auth.currentUser?.id)
    : staff;

  // --- Operational Audit Calc (Only for Owner) ---
  const totalRevenueAll = staff.reduce((acc, s) => acc + s.weeklyRevenue, 0);
  const totalLaborCostAll = staff.reduce((acc, s) => acc + calculatePayroll(s).totalEarnings, 0);
  const laborCostRatio = totalRevenueAll > 0 ? (totalLaborCostAll / totalRevenueAll) * 100 : 0;

  return (
    <div className="space-y-6">
      
      {/* Operational Audit Header - ONLY VISIBLE TO OWNER */}
      {auth.userRole === 'OWNER' && (
        <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg flex flex-col md:flex-row justify-between items-center gap-6 border border-slate-800">
            <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                   <ChartBarIcon className="w-6 h-6 text-green-400" />
                   Operational Audit
                </h2>
                <p className="text-slate-400 text-sm mt-1">Real-time payroll efficiency metrics.</p>
            </div>
            <div className="flex gap-8 items-center">
               <div className="text-center hidden md:block">
                  <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Total Revenue</p>
                  <p className="text-xl font-bold text-white">{currency}{totalRevenueAll.toLocaleString()}</p>
               </div>
               <div className="text-center hidden md:block">
                  <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Total Labor Cost</p>
                  <p className="text-xl font-bold text-orange-400">{currency}{totalLaborCostAll.toLocaleString()}</p>
               </div>
               <div className="border-l border-slate-700 pl-8 text-center">
                    <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Labor Cost Ratio</p>
                    <p className={`text-3xl font-bold ${laborCostRatio > 35 ? 'text-red-500' : 'text-green-400'}`}>
                        {laborCostRatio.toFixed(1)}%
                    </p>
                    <p className="text-[10px] text-slate-500">Target: 20% - 30%</p>
               </div>
            </div>
        </div>
      )}

      {/* Title & Colorful Date Filter Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4 mt-8 mb-4">
        <h3 className="text-xl font-bold text-slate-900">
            {auth.userRole === 'STAFF' ? 'My Performance & Payroll' : 'Staff Performance & Payroll (Gamified)'}
        </h3>
        
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-1 rounded-xl shadow-lg transform hover:scale-[1.01] transition-transform">
            <div className="bg-slate-900/90 backdrop-blur rounded-lg px-4 py-2 flex items-center gap-4 text-white">
                <span className="text-xs font-bold uppercase tracking-widest text-pink-300 flex items-center gap-1">
                    🗓️ Range
                </span>
                <div className="flex items-center gap-2">
                    <input 
                        type="date" 
                        className="bg-white/10 border border-white/20 rounded px-2 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium"
                        value={dateRange.start} 
                        onChange={e => setDateRange({...dateRange, start: e.target.value})} 
                    />
                    <span className="text-white/50 text-xs font-bold">➜</span>
                    <input 
                        type="date" 
                        className="bg-white/10 border border-white/20 rounded px-2 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-pink-500 font-medium"
                        value={dateRange.end} 
                        onChange={e => setDateRange({...dateRange, end: e.target.value})} 
                    />
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {displayedStaff.map((s) => {
          const payroll = calculatePayroll(s);
          const badges = getStaffBadges(s);
          const dueAmount = payroll.totalEarnings - (s.paidAmount || 0);
          
          // Get Dynamic Stats based on Date Range
          const { totalRevenue, serviceMap } = getStaffStatsInRange(s.id);

          return (
            <div key={s.id} className="bg-white rounded-xl shadow border border-slate-200 flex flex-col relative overflow-hidden transition-all hover:shadow-md group">
              {/* Card Header */}
              <div className="p-6 pb-4 flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                        <img src={s.avatarUrl} alt={s.name} className="w-14 h-14 rounded-full object-cover border-2 border-slate-100 shadow-sm" />
                        <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${s.isClockedIn ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-800">{s.name}</h3>
                            <button 
                                onClick={() => openEditModal(s)}
                                className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                            >
                                <CogIcon className="w-3 h-3" /> Edit Profile
                            </button>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold border border-slate-200">{s.role}</span>
                            <span className="text-[10px] text-slate-400 font-medium">{s.compensationModel.replace(/_/g, ' ')}</span>
                        </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                      {badges.map(b => (
                          <span key={b} className="bg-yellow-100 text-yellow-800 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm border border-yellow-200">
                              {b}
                          </span>
                      ))}
                  </div>
              </div>

              {/* Insight Section */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-100">
                  <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Est. Earnings</p>
                          <p className="text-lg font-bold text-slate-800">{currency}{payroll.totalEarnings.toLocaleString()}</p>
                      </div>
                      <div>
                          <p className="text-[10px] text-slate-500 uppercase font-bold">Paid</p>
                          <p className="text-lg font-bold text-green-600">{currency}{(s.paidAmount || 0).toLocaleString()}</p>
                      </div>
                      <div className="relative">
                           <p className="text-[10px] text-slate-500 uppercase font-bold">Due</p>
                           <p className={`text-lg font-bold ${dueAmount > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                               {currency}{dueAmount.toLocaleString()}
                           </p>
                           {dueAmount > 0 && <span className="absolute -top-1 right-0 flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                            </span>}
                      </div>
                  </div>
                  
                  <div>
                      <p className="text-xs text-slate-500 uppercase font-bold mb-2">Service Breakdown (Range)</p>
                      <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                          {Object.keys(serviceMap).length === 0 ? (
                              <p className="text-xs text-slate-400 italic">No services in this period.</p>
                          ) : (
                              Object.entries(serviceMap).map(([svcName, stats]) => (
                                  <div key={svcName} className="flex justify-between text-xs border-b border-slate-200 last:border-0 pb-1">
                                      <span className="text-slate-700 font-medium">{svcName} <span className="text-slate-400">x{stats.count}</span></span>
                                      <span className="text-slate-600">{currency}{stats.amount}</span>
                                  </div>
                              ))
                          )}
                      </div>
                  </div>
              </div>
              
              {/* Footer */}
              <div className="p-4 bg-white mt-auto border-t border-slate-50">
                  <div className="flex justify-between items-center">
                      <div className="text-xs text-slate-500 max-w-[50%]">
                          <p className="truncate" title={payroll.breakdown}>Contract: {payroll.breakdown}</p>
                      </div>
                      {auth.userRole === 'OWNER' && (
                        <button 
                            onClick={() => { setPayoutStaff(s); setSimPayoutAmount(dueAmount.toString()); }}
                            disabled={dueAmount <= 0}
                            className={`text-xs font-bold px-3 py-2 rounded shadow transition-all transform active:scale-95 ${dueAmount > 0 ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-lg' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                        >
                            {dueAmount > 0 ? 'Simulate bKash Payout' : 'All Settled'}
                        </button>
                      )}
                  </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* --- ENHANCED MODAL: EDIT STAFF --- */}
      {editingStaff && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                  {/* Modal Header */}
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-900 text-white">
                      <div>
                          <h3 className="font-bold text-xl">Manage Profile: {editingStaff.name}</h3>
                          <p className="text-xs text-slate-400">Update details, documents, and view history.</p>
                      </div>
                      <button onClick={() => setEditingStaff(null)} className="text-slate-400 hover:text-white transition-colors bg-slate-800 p-1 rounded-full">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                  </div>

                  {/* Tabs */}
                  <div className="flex border-b border-gray-200 bg-gray-50">
                      <button 
                        onClick={() => setActiveTab('profile')}
                        className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'profile' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                      >
                          Profile Details
                      </button>
                      <button 
                        onClick={() => setActiveTab('documents')}
                        className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'documents' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                      >
                          Documents (NID/Photo)
                      </button>
                      <button 
                        onClick={() => setActiveTab('salary')}
                        className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'salary' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                      >
                          Salary Sheet
                      </button>
                  </div>

                  {/* Content */}
                  <div className="flex-1 overflow-y-auto p-6 bg-white">
                      {/* TAB 1: PROFILE */}
                      {activeTab === 'profile' && (
                          <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name</label>
                                        <input type="text" className="w-full border rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} disabled={auth.userRole === 'STAFF'} />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phone</label>
                                        <input type="text" className="w-full border rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.phone || ''} onChange={e => setEditForm({...editForm, phone: e.target.value})} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Role</label>
                                    <select className="w-full border rounded px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value as any})} disabled={auth.userRole === 'STAFF'}>
                                        <option value="Barber">Barber</option>
                                        <option value="Manager">Manager</option>
                                        <option value="Trainee">Trainee</option>
                                    </select>
                                </div>
                                {editingStaff.compensationModel === 'SALARY_PLUS_COMMISSION' && auth.userRole === 'OWNER' && (
                                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                        <h4 className="text-sm font-bold text-slate-700 mb-2">Contract Adjustments</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Base Salary</label>
                                                <input type="number" className="w-full border rounded px-3 py-2 text-sm" value={editForm.baseSalary || 0} onChange={e => setEditForm({...editForm, baseSalary: parseFloat(e.target.value)})} />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Comm %</label>
                                                <input type="number" className="w-full border rounded px-3 py-2 text-sm" value={((editForm.commissionRate || 0) * 100).toFixed(0)} onChange={e => setEditForm({...editForm, commissionRate: parseFloat(e.target.value)/100})} />
                                            </div>
                                        </div>
                                    </div>
                                )}
                          </div>
                      )}

                      {/* TAB 2: DOCUMENTS */}
                      {activeTab === 'documents' && (
                          <div className="space-y-6">
                              {/* Photo Upload */}
                              <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex gap-4 items-center hover:border-blue-400 transition-colors bg-slate-50">
                                  <div className="w-20 h-20 rounded-full bg-slate-200 overflow-hidden flex-shrink-0">
                                      <img src={avatarPreview || editingStaff.avatarUrl} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="flex-1">
                                      <h4 className="font-bold text-slate-800 text-sm">Profile Photo</h4>
                                      <p className="text-xs text-slate-500 mb-2">Visible on staff terminal.</p>
                                      <div className="flex gap-2">
                                        <label className="bg-white border border-slate-300 text-slate-600 text-xs font-bold px-3 py-1.5 rounded cursor-pointer hover:bg-slate-100">
                                            Change Photo
                                            <input type="file" accept="image/*" className="hidden" onChange={e => handleFileChange(e, 'avatar')} />
                                        </label>
                                        {avatarPreview && (
                                            <a href={avatarPreview} download={`photo_${editingStaff.name}.jpg`} className="bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded hover:bg-slate-700">
                                                Download
                                            </a>
                                        )}
                                      </div>
                                  </div>
                              </div>

                              {/* NID Upload */}
                              <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex gap-4 items-center hover:border-blue-400 transition-colors bg-slate-50">
                                  <div className="w-32 h-20 rounded bg-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center text-slate-400">
                                      {nidPreview ? <img src={nidPreview} className="w-full h-full object-cover" /> : <span className="text-xs">No NID</span>}
                                  </div>
                                  <div className="flex-1">
                                      <h4 className="font-bold text-slate-800 text-sm">National ID Card</h4>
                                      <div className="mb-2">
                                         <label className="block text-[10px] text-slate-400 uppercase font-bold">NID Number</label>
                                         <input type="text" className="w-full bg-transparent border-b border-slate-300 text-sm py-1 focus:border-blue-500 outline-none" placeholder="Enter NID No" value={editForm.nidNumber || ''} onChange={e => setEditForm({...editForm, nidNumber: e.target.value})} disabled={auth.userRole === 'STAFF'} />
                                      </div>
                                      <div className="flex gap-2">
                                        <label className="bg-white border border-slate-300 text-slate-600 text-xs font-bold px-3 py-1.5 rounded cursor-pointer hover:bg-slate-100">
                                            Upload Scan
                                            <input type="file" accept="image/*" className="hidden" onChange={e => handleFileChange(e, 'nid')} />
                                        </label>
                                        {nidPreview && (
                                            <a href={nidPreview} download={`nid_${editingStaff.name}.jpg`} className="bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded hover:bg-slate-700">
                                                Download
                                            </a>
                                        )}
                                      </div>
                                  </div>
                              </div>
                          </div>
                      )}

                      {/* TAB 3: SALARY SHEET */}
                      {activeTab === 'salary' && (
                          <div className="space-y-4">
                              <div className="bg-green-50 p-4 rounded-lg flex justify-between items-center border border-green-100">
                                  <div>
                                      <p className="text-xs text-green-700 font-bold uppercase">Current Due</p>
                                      <p className="text-xl font-bold text-green-800">{currency}{(calculatePayroll(editingStaff).totalEarnings - (editingStaff.paidAmount || 0)).toLocaleString()}</p>
                                  </div>
                                  {auth.userRole === 'OWNER' && (
                                    <button onClick={() => { setEditingStaff(null); setPayoutStaff(editingStaff); setSimPayoutAmount((calculatePayroll(editingStaff).totalEarnings - (editingStaff.paidAmount || 0)).toString()) }} className="bg-green-600 text-white text-xs font-bold px-3 py-2 rounded shadow hover:bg-green-700">
                                        Pay Now
                                    </button>
                                  )}
                              </div>

                              <div className="overflow-hidden border border-slate-200 rounded-lg">
                                  <table className="w-full text-left text-sm">
                                      <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs border-b border-slate-200">
                                          <tr>
                                              <th className="p-3">Month</th>
                                              <th className="p-3">Earned</th>
                                              <th className="p-3">Paid</th>
                                              <th className="p-3">Status</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                          {(editingStaff.salaryHistory || []).map((rec, idx) => (
                                              <tr key={idx} className="hover:bg-slate-50">
                                                  <td className="p-3 font-medium text-slate-800">{rec.month}</td>
                                                  <td className="p-3">{currency}{rec.earned.toLocaleString()}</td>
                                                  <td className="p-3">{currency}{rec.paid.toLocaleString()}</td>
                                                  <td className="p-3">
                                                      <span className={`px-2 py-1 rounded text-xs font-bold ${rec.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                          {rec.status}
                                                      </span>
                                                  </td>
                                              </tr>
                                          ))}
                                          {(!editingStaff.salaryHistory || editingStaff.salaryHistory.length === 0) && (
                                              <tr>
                                                  <td colSpan={4} className="p-6 text-center text-slate-400 italic">No historical records found.</td>
                                              </tr>
                                          )}
                                      </tbody>
                                  </table>
                              </div>
                          </div>
                      )}
                  </div>

                  {/* Footer Actions */}
                  <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                      <button onClick={() => setEditingStaff(null)} className="px-4 py-2 text-slate-500 font-bold hover:text-slate-700 text-sm">Cancel</button>
                      <button onClick={saveStaffUpdates} className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg shadow hover:bg-blue-700 transition-colors text-sm">Save Changes</button>
                  </div>
              </div>
          </div>
      )}

      {/* --- MODAL: PAYOUT SIMULATION (Partial Pay Support) --- */}
      {payoutStaff && auth.userRole === 'OWNER' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden border-t-4 border-pink-600">
                  <div className="p-6 text-center">
                      <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <span className="text-2xl">💸</span>
                      </div>
                      <h3 className="text-xl font-bold text-slate-800 mb-1">Payout to {payoutStaff.name}</h3>
                      <p className="text-sm text-slate-500 mb-6">Process instant salary/commission transfer.</p>
                      
                      <div className="bg-slate-50 rounded-lg p-4 text-left mb-6 border border-slate-100">
                          <div className="flex justify-between mb-2">
                            <label className="block text-xs font-bold text-slate-500 uppercase">Amount ({currency})</label>
                            <span className="text-xs text-blue-600 font-bold cursor-pointer hover:underline" onClick={() => setSimPayoutAmount((calculatePayroll(payoutStaff).totalEarnings - (payoutStaff.paidAmount || 0)).toString())}>Max Due</span>
                          </div>
                          <input 
                            type="number" 
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xl font-bold text-slate-800 focus:ring-2 focus:ring-pink-500 outline-none" 
                            value={simPayoutAmount} 
                            onChange={e => setSimPayoutAmount(e.target.value)}
                          />
                          <div className="mt-3">
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Method</label>
                              <div className="flex gap-2">
                                  {['bKash', 'Nagad', 'Cash'].map(m => (
                                      <button 
                                        key={m} 
                                        onClick={() => setSimPayoutMethod(m)}
                                        className={`flex-1 py-1.5 text-xs font-bold rounded border ${simPayoutMethod === m ? 'bg-pink-600 text-white border-pink-600' : 'bg-white text-slate-600 border-slate-200'}`}
                                      >
                                          {m}
                                      </button>
                                  ))}
                              </div>
                          </div>
                      </div>

                      <div className="flex gap-3">
                          <button onClick={() => setPayoutStaff(null)} className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-lg">Cancel</button>
                          <button onClick={handleSimulatePayout} className="flex-1 py-3 text-sm font-bold bg-pink-600 text-white rounded-lg hover:bg-pink-700 shadow-lg shadow-pink-200">Confirm Transfer</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default StaffAnalytics;
