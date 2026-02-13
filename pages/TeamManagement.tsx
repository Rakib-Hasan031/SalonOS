import React, { useState, useEffect } from 'react';
import { useStore } from '../services/mockStore';
import { Staff, CompensationModel } from '../types';
import { CURRENCY_SYMBOL } from '../constants';
import { UsersIcon } from '../components/icons';

const TeamManagement: React.FC = () => {
  const { staff, addStaff, deleteStaff } = useStore();

  // Form State
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'Barber' | 'Manager' | 'Trainee'>('Barber');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffHiringDate, setNewStaffHiringDate] = useState('');
  const [newStaffNid, setNewStaffNid] = useState('');
  
  // Progressive Disclosure: Compensation Model
  const [compModel, setCompModel] = useState<CompensationModel>('FIXED_COMMISSION');
  const [baseSalary, setBaseSalary] = useState('');
  const [commRate, setCommRate] = useState('40'); // % (Commission Split or Rate)
  const [dailyRate, setDailyRate] = useState('');
  const [foodAllow, setFoodAllow] = useState('');
  const [payoutChannel, setPayoutChannel] = useState('Cash');

  // Preview Calculation State
  const [estimatedEarning, setEstimatedEarning] = useState(0);
  const [previewSplitText, setPreviewSplitText] = useState('');

  // Image Upload Simulation
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const imageUrl = URL.createObjectURL(file);
      setPreviewImage(imageUrl);
    }
  };

  // Recalculate Preview when inputs change
  useEffect(() => {
    const estWeeklyRevenue = 4000; // Assumption based on 20 services * 200 BDT
    let earning = 0;
    let splitText = '';

    if (compModel === 'FIXED_COMMISSION') {
        const split = parseFloat(commRate) || 0;
        earning = estWeeklyRevenue * (split / 100);
        splitText = `${split}% Share`;
    } else if (compModel === 'SALARY_PLUS_COMMISSION') {
        const base = parseFloat(baseSalary) || 0;
        const comm = parseFloat(commRate) || 0;
        earning = (base / 4) + (estWeeklyRevenue * (comm / 100)); // Weekly approx
        splitText = `৳${base}/mo + ${comm}%`;
    } else if (compModel === 'TRAINEE') {
        const allowance = parseFloat(foodAllow) || 0;
        earning = allowance / 4; 
        splitText = 'Fixed Allowance';
    } else if (compModel === 'DAILY_WAGE') {
        const daily = parseFloat(dailyRate) || 0;
        earning = daily * 6; // 6 days
        splitText = `৳${daily}/day`;
    }
    
    setEstimatedEarning(Math.round(earning));
    setPreviewSplitText(splitText);
  }, [compModel, baseSalary, commRate, dailyRate, foodAllow]);


  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName) return;

    const newStaffMember: Staff = {
      id: Date.now().toString(),
      name: newStaffName,
      role: newStaffRole,
      avatarUrl: previewImage || `https://picsum.photos/100/100?random=${Date.now()}`,
      weeklyRevenue: 0,
      totalUniqueCustomers: 0,
      returningCustomers: 0,
      isClockedIn: false,
      daysWorked: 0,
      phone: newStaffPhone,
      email: newStaffEmail,
      hiringDate: newStaffHiringDate,
      nidNumber: newStaffNid,
      
      // Compensation
      compensationModel: compModel,
      baseSalary: baseSalary ? parseFloat(baseSalary) : undefined,
      commissionRate: commRate ? parseFloat(commRate) / 100 : undefined,
      dailyRate: dailyRate ? parseFloat(dailyRate) : undefined,
      foodAllowance: foodAllow ? parseFloat(foodAllow) : undefined,
      
      // Payroll State
      paidAmount: 0,
    };

    addStaff(newStaffMember);
    
    // Reset Form
    setNewStaffName('');
    setNewStaffPhone('');
    setPreviewImage(null);
    alert("Staff Contract Created!");
  };

  return (
    <div className="space-y-6">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <h2 className="text-2xl font-bold text-slate-800">Staff Onboarding & Contract</h2>
        <p className="text-slate-500">Add a new barber and define the financial relationship.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Left: The Wizard Form */}
           <div className="lg:col-span-2 space-y-6">
              
              {/* Step 1: Basic Info */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-slate-900 text-white text-xs flex items-center justify-center">1</span>
                      Basic Profile
                  </h3>
                  <div className="flex gap-6">
                     <div className="flex-shrink-0">
                        <label className="cursor-pointer group block text-center">
                            <div className="w-20 h-20 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden mx-auto hover:border-blue-500 transition-colors">
                                {previewImage ? (
                                    <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-2xl text-slate-300">📷</span>
                                )}
                            </div>
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                            <span className="text-[10px] text-blue-600 mt-2 block font-medium">Upload Photo</span>
                        </label>
                     </div>
                     <div className="flex-1 grid grid-cols-2 gap-4">
                        <div className="col-span-2 sm:col-span-1">
                            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name</label>
                            <input type="text" value={newStaffName} onChange={e => setNewStaffName(e.target.value)} placeholder="e.g. Rahim Mia" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                            <label className="block text-xs font-bold text-slate-600 mb-1">Mobile</label>
                            <input type="tel" value={newStaffPhone} onChange={e => setNewStaffPhone(e.target.value)} placeholder="017..." className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-xs font-bold text-slate-600 mb-1">Role Level</label>
                            <select value={newStaffRole} onChange={e => setNewStaffRole(e.target.value as any)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none bg-white">
                                <option value="Barber">Senior Barber (Ustaad)</option>
                                <option value="Manager">Manager</option>
                                <option value="Trainee">Trainee/Junior</option>
                            </select>
                        </div>
                     </div>
                  </div>
              </div>

              {/* Step 2: Financial Model */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-slate-900 text-white text-xs flex items-center justify-center">2</span>
                      Payment & Contract Model
                  </h3>
                  
                  <p className="text-xs text-slate-500 mb-3">Select how this staff member will be compensated.</p>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                      <button onClick={() => setCompModel('FIXED_COMMISSION')} className={`px-4 py-3 rounded-lg border text-left transition-all ${compModel === 'FIXED_COMMISSION' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:bg-slate-50'}`}>
                          <div className="font-bold text-sm text-slate-900">Fixed Commission</div>
                          <div className="text-xs text-slate-500 mt-1">No Salary. Pure Revenue Share.</div>
                      </button>
                      <button onClick={() => setCompModel('SALARY_PLUS_COMMISSION')} className={`px-4 py-3 rounded-lg border text-left transition-all ${compModel === 'SALARY_PLUS_COMMISSION' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:bg-slate-50'}`}>
                          <div className="font-bold text-sm text-slate-900">Salary + Commission</div>
                          <div className="text-xs text-slate-500 mt-1">Base Pay + Performance Bonus.</div>
                      </button>
                      <button onClick={() => setCompModel('TRAINEE')} className={`px-4 py-3 rounded-lg border text-left transition-all ${compModel === 'TRAINEE' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:bg-slate-50'}`}>
                          <div className="font-bold text-sm text-slate-900">Trainee / Apprentice</div>
                          <div className="text-xs text-slate-500 mt-1">Allowance + Food/Lodging.</div>
                      </button>
                      <button onClick={() => setCompModel('DAILY_WAGE')} className={`px-4 py-3 rounded-lg border text-left transition-all ${compModel === 'DAILY_WAGE' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:bg-slate-50'}`}>
                          <div className="font-bold text-sm text-slate-900">Daily Wage</div>
                          <div className="text-xs text-slate-500 mt-1">Fixed daily cash payment.</div>
                      </button>
                  </div>

                  {/* Dynamic Inputs */}
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                      {compModel === 'FIXED_COMMISSION' && (
                          <div>
                              <label className="block text-xs font-bold text-slate-600 mb-1">Commission Split (Staff %)</label>
                              <input type="range" min="30" max="70" value={commRate} onChange={e => setCommRate(e.target.value)} className="w-full accent-blue-600" />
                              <div className="flex justify-between text-xs font-bold text-slate-700 mt-1">
                                  <span>Owner: {100 - parseInt(commRate)}%</span>
                                  <span>Staff: {commRate}%</span>
                              </div>
                              <p className="text-[10px] text-slate-500 mt-2 bg-yellow-50 p-2 border border-yellow-100 rounded text-yellow-800">⚠️ Common for Local Salons: 40-50% to Staff.</p>
                          </div>
                      )}

                      {compModel === 'SALARY_PLUS_COMMISSION' && (
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-xs font-bold text-slate-600 mb-1">Base Monthly Salary (BDT)</label>
                                  <input type="number" value={baseSalary} onChange={e => setBaseSalary(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none" placeholder="8000" />
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-slate-600 mb-1">Comm. per Service (%)</label>
                                  <input type="number" value={commRate} onChange={e => setCommRate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none" placeholder="10" />
                              </div>
                          </div>
                      )}

                      {compModel === 'TRAINEE' && (
                          <div>
                                <label className="block text-xs font-bold text-slate-600 mb-1">Monthly Pocket Money (BDT)</label>
                                <input type="number" value={foodAllow} onChange={e => setFoodAllow(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none" placeholder="1000" />
                                <div className="mt-2 flex items-center gap-2">
                                    <input type="checkbox" checked readOnly className="accent-blue-600" />
                                    <label className="text-xs text-slate-600">Include Food & Mess Housing Benefit</label>
                                </div>
                          </div>
                      )}

                      {compModel === 'DAILY_WAGE' && (
                           <div>
                                <label className="block text-xs font-bold text-slate-600 mb-1">Daily Rate (BDT)</label>
                                <input type="number" value={dailyRate} onChange={e => setDailyRate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none" placeholder="350" />
                           </div>
                      )}
                  </div>
              </div>

              {/* Step 3: Payment Channel */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-slate-900 text-white text-xs flex items-center justify-center">3</span>
                      Payout Channel
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {['Cash', 'bKash', 'Nagad', 'Bank'].map(channel => (
                        <label key={channel} className="cursor-pointer">
                            <input type="radio" name="payout" className="peer sr-only" checked={payoutChannel === channel} onChange={() => setPayoutChannel(channel)} />
                            <div className="p-3 rounded-lg border border-slate-200 peer-checked:border-blue-500 peer-checked:bg-blue-50 flex flex-col items-center gap-2 transition-all">
                                <span className={`text-xs font-bold ${channel === 'bKash' ? 'text-pink-600' : channel === 'Nagad' ? 'text-orange-600' : 'text-slate-600'}`}>{channel}</span>
                            </div>
                        </label>
                      ))}
                  </div>
              </div>

           </div>

           {/* Right: Sticky Preview Card */}
           <div className="lg:col-span-1 space-y-8">
              <div className="sticky top-6">
                 <h3 className="font-bold text-slate-500 text-xs uppercase tracking-wider mb-3">Contract Preview</h3>
                 
                 <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden border border-slate-800">
                      {/* Decor */}
                      <div className="absolute top-0 right-0 w-24 h-24 bg-slate-800 rounded-bl-full opacity-50 -mr-4 -mt-4"></div>
                      
                      <div className="flex items-center gap-4 mb-6 relative z-10">
                          <div className="w-14 h-14 bg-slate-700 rounded-full flex items-center justify-center border-2 border-slate-600 overflow-hidden shadow-md">
                              {previewImage ? <img src={previewImage} className="w-full h-full object-cover" /> : <span className="text-2xl">👤</span>}
                          </div>
                          <div>
                              <h2 className="font-bold text-lg">{newStaffName || 'New Staff'}</h2>
                              <span className="bg-slate-800 px-2 py-0.5 rounded text-xs text-slate-300 font-medium border border-slate-700">{newStaffRole}</span>
                          </div>
                      </div>

                      <div className="space-y-4 relative z-10">
                          <div className="bg-slate-800/50 p-3 rounded-lg backdrop-blur-sm border border-slate-700">
                              <p className="text-xs text-slate-400 mb-1">Contract Type</p>
                              <p className="font-bold text-sm">{compModel.replace(/_/g, ' ')}</p>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                              <div className="bg-slate-800/50 p-3 rounded-lg backdrop-blur-sm border border-slate-700">
                                  <p className="text-xs text-slate-400 mb-1">Split/Salary</p>
                                  <p className="font-bold text-sm">{previewSplitText || '-'}</p>
                              </div>
                              <div className="bg-slate-800/50 p-3 rounded-lg backdrop-blur-sm border border-slate-700">
                                  <p className="text-xs text-slate-400 mb-1">Payout Via</p>
                                  <p className="font-bold text-sm">{payoutChannel}</p>
                              </div>
                          </div>

                          <div className="pt-4 border-t border-slate-700">
                              <p className="text-xs text-slate-400 mb-2">Simulated Weekly Earning*</p>
                              <div className="flex justify-between items-end">
                                  <span className="text-2xl font-bold text-white">৳ {estimatedEarning.toLocaleString()}</span>
                                  <span className="text-xs text-slate-500 text-right">*Based on avg<br/>20 cuts/week</span>
                              </div>
                          </div>
                      </div>
                 </div>

                 <button onClick={handleAddStaff} className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg transition-all flex items-center justify-center gap-2">
                     <span>Create Contract</span>
                 </button>
              </div>
           </div>

           {/* Full Staff List (New Section) */}
           <div className="lg:col-span-3 mt-8">
              <h3 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">
                  <UsersIcon className="w-5 h-5 text-slate-500" />
                  Active Team Members
              </h3>
              
              <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                          <tr>
                              <th className="p-4">Staff Member</th>
                              <th className="p-4">Role</th>
                              <th className="p-4">Contact</th>
                              <th className="p-4">Contract</th>
                              <th className="p-4 text-right">Actions</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {staff.map((s) => (
                              <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                                  <td className="p-4 flex items-center gap-3">
                                      <img src={s.avatarUrl} alt={s.name} className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                                      <div>
                                          <p className="font-bold text-slate-800 text-sm">{s.name}</p>
                                          <p className="text-xs text-slate-500">ID: {s.id.slice(-4)}</p>
                                      </div>
                                  </td>
                                  <td className="p-4">
                                      <span className={`px-2 py-1 rounded text-xs font-bold ${s.role === 'Manager' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>
                                          {s.role}
                                      </span>
                                  </td>
                                  <td className="p-4 text-sm text-slate-600">
                                      <p>{s.phone || 'N/A'}</p>
                                  </td>
                                  <td className="p-4">
                                      <p className="text-xs font-medium text-slate-700">{s.compensationModel.replace(/_/g, ' ')}</p>
                                      {s.baseSalary && <p className="text-[10px] text-slate-400">Salary: {s.baseSalary}</p>}
                                  </td>
                                  <td className="p-4 text-right">
                                      <button 
                                          onClick={() => {
                                              if (window.confirm(`Are you sure you want to remove ${s.name}?`)) {
                                                  deleteStaff(s.id);
                                              }
                                          }}
                                          className="text-red-500 hover:text-red-700 text-xs font-bold hover:bg-red-50 px-3 py-1.5 rounded transition-colors"
                                      >
                                          Remove
                                      </button>
                                  </td>
                              </tr>
                          ))}
                          {staff.length === 0 && (
                              <tr>
                                  <td colSpan={5} className="p-8 text-center text-slate-400 italic">No staff members found.</td>
                              </tr>
                          )}
                      </tbody>
                  </table>
              </div>
           </div>
      </div>
    </div>
  );
};

export default TeamManagement;