
import React, { useState } from 'react';
import { useStore } from '../services/mockStore';
import { TableIcon, PencilIcon, TrashIcon } from '../components/icons';
import { Transaction } from '../types';

const TransactionLogs: React.FC = () => {
  const { transactions, staff, deleteTransaction, deleteTransactions, updateTransaction, approveTransactions, services: allServices, shopSettings } = useStore();
  const currency = shopSettings.currency;
  
  // Filtering State
  const [filterStaff, setFilterStaff] = useState<string>('ALL');
  const [filterDateStart, setFilterDateStart] = useState<string>('');
  const [filterDateEnd, setFilterDateEnd] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Bulk Action State
  const [selectedTxIds, setSelectedTxIds] = useState<string[]>([]);

  // Edit Modal State
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editForm, setEditForm] = useState<Partial<Transaction>>({});
  const [editTimestampLocal, setEditTimestampLocal] = useState('');

  // Logic
  const filteredTx = transactions.filter(t => {
      const sMatches = filterStaff === 'ALL' || t.staffId === filterStaff;
      const stMatches = filterStatus === 'ALL' || t.status === filterStatus;
      
      const tDate = t.timestamp.split('T')[0];
      const startMatches = !filterDateStart || tDate >= filterDateStart;
      const endMatches = !filterDateEnd || tDate <= filterDateEnd;
      
      return sMatches && stMatches && startMatches && endMatches;
  });

  // Calculate if any pending items are selected to show/hide "Approve" button
  const hasPendingSelection = selectedTxIds.some(id => {
      const tx = transactions.find(t => t.id === id);
      return tx && tx.status === 'PENDING';
  });

  // Bulk Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.checked) {
          setSelectedTxIds(filteredTx.map(t => t.id));
      } else {
          setSelectedTxIds([]);
      }
  };

  const handleSelectOne = (id: string) => {
      if (selectedTxIds.includes(id)) {
          setSelectedTxIds(selectedTxIds.filter(tid => tid !== id));
      } else {
          setSelectedTxIds([...selectedTxIds, id]);
      }
  };

  const executeBulkApprove = () => {
      // Filter out only pending IDs from the selection
      const pendingIds = selectedTxIds.filter(id => {
          const tx = transactions.find(t => t.id === id);
          return tx && tx.status === 'PENDING';
      });

      if (pendingIds.length === 0) return;

      if (window.confirm(`Approve ${pendingIds.length} pending transactions? This will update staff revenue and deduct inventory.`)) {
          approveTransactions(pendingIds);
          setSelectedTxIds([]); // Clear selection after action
      }
  };

  const executeBulkDelete = () => {
      if (window.confirm(`Permanently delete ${selectedTxIds.length} transactions? This cannot be undone.`)) {
          deleteTransactions(selectedTxIds);
          setSelectedTxIds([]);
      }
  };

  const handleEditClick = (tx: Transaction) => {
    setEditingTx(tx);
    setEditForm({ ...tx });
    // Convert ISO to local datetime-local format (YYYY-MM-DDTHH:MM)
    const date = new Date(tx.timestamp);
    const localIso = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
    setEditTimestampLocal(localIso);
  };

  const handleSaveEdit = () => {
      if (editingTx && editForm) {
          updateTransaction(editingTx.id, {
              ...editForm,
              timestamp: new Date(editTimestampLocal).toISOString()
          });
          setEditingTx(null);
      }
  };

  const toggleServiceInEdit = (serviceId: string, serviceName: string, servicePrice: number) => {
      const currentServices = editForm.services || [];
      const exists = currentServices.find(s => s.id === serviceId);
      
      let newServices;
      if (exists) {
          newServices = currentServices.filter(s => s.id !== serviceId);
      } else {
          newServices = [...currentServices, { id: serviceId, name: serviceName, price: servicePrice }];
      }
      
      // Auto-update amount based on services selected (Optional convenience)
      const newAmount = newServices.reduce((acc, s) => acc + s.price, 0);
      
      setEditForm({ 
          ...editForm, 
          services: newServices,
          amount: newAmount,
          originalAmount: newAmount
      });
  };

  return (
    <div className="space-y-6 relative min-h-screen pb-20">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 border-b border-gray-200 pb-6">
        <div>
           <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
             <TableIcon className="w-6 h-6 text-slate-600" />
             Transaction Logs
           </h2>
           <p className="text-slate-500 mt-1">Master record of all services and payments.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Date Range</label>
              <div className="flex gap-2">
                  <input type="date" className="w-full text-sm border border-slate-300 rounded px-2 py-1.5" value={filterDateStart} onChange={e => setFilterDateStart(e.target.value)} />
                  <input type="date" className="w-full text-sm border border-slate-300 rounded px-2 py-1.5" value={filterDateEnd} onChange={e => setFilterDateEnd(e.target.value)} />
              </div>
          </div>
          <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Staff</label>
              <select className="w-full text-sm border border-slate-300 rounded px-2 py-1.5" value={filterStaff} onChange={e => setFilterStaff(e.target.value)}>
                  <option value="ALL">All Staff</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
          </div>
          <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Status</label>
              <select className="w-full text-sm border border-slate-300 rounded px-2 py-1.5" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option value="ALL">All Status</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
              </select>
          </div>
          <div className="flex items-end">
             <button 
                onClick={() => { setFilterDateStart(''); setFilterDateEnd(''); setFilterStaff('ALL'); setFilterStatus('ALL'); }}
                className="w-full bg-slate-100 text-slate-600 hover:bg-slate-200 text-sm font-bold py-2 rounded transition-colors"
             >
                 Reset Filters
             </button>
          </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
          <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                  <tr>
                      <th className="p-4 w-10">
                          <input 
                            type="checkbox" 
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                            onChange={handleSelectAll}
                            checked={filteredTx.length > 0 && selectedTxIds.length === filteredTx.length}
                          />
                      </th>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Staff Member</th>
                      <th className="p-4">Services</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Amount</th>
                      <th className="p-4 text-right">Actions</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {filteredTx.length === 0 ? (
                      <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-400">No transactions found matching filters.</td>
                      </tr>
                  ) : (
                      filteredTx.map(t => {
                          const s = staff.find(st => st.id === t.staffId);
                          const isSelected = selectedTxIds.includes(t.id);
                          return (
                              <tr key={t.id} className={`transition-colors text-sm ${isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                                  <td className="p-4">
                                      <input 
                                        type="checkbox" 
                                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                                        checked={isSelected}
                                        onChange={() => handleSelectOne(t.id)}
                                      />
                                  </td>
                                  <td className="p-4 text-slate-600 whitespace-nowrap">
                                      {new Date(t.timestamp).toLocaleDateString()} <br/> 
                                      <span className="text-xs text-slate-400">{new Date(t.timestamp).toLocaleTimeString()}</span>
                                  </td>
                                  <td className="p-4 font-medium text-slate-800">{s?.name || 'Unknown'}</td>
                                  <td className="p-4 text-slate-600 max-w-xs truncate" title={t.services.map(ser => ser.name).join(', ')}>
                                      {t.services.map(ser => ser.name).join(', ')}
                                  </td>
                                  <td className="p-4">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${t.paymentMethod === 'CASH' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-pink-50 text-pink-700 border-pink-200'}`}>
                                          {t.paymentMethod}
                                      </span>
                                  </td>
                                  <td className="p-4">
                                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                          t.status === 'APPROVED' ? 'bg-blue-50 text-blue-700' : 
                                          t.status === 'PENDING' ? 'bg-orange-50 text-orange-700' : 
                                          'bg-red-50 text-red-700'
                                      }`}>
                                          {t.status}
                                      </span>
                                  </td>
                                  <td className="p-4 text-right font-mono font-bold text-slate-800">{currency}{t.amount}</td>
                                  <td className="p-4 text-right flex justify-end gap-2">
                                      <button 
                                        onClick={() => handleEditClick(t)}
                                        className="text-blue-600 hover:text-blue-800 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                                      >
                                          <PencilIcon className="w-3 h-3" />
                                          <span className="text-xs font-bold">Edit</span>
                                      </button>
                                      <button 
                                        onClick={() => { if(window.confirm('Delete this record? Inventory will NOT be restored.')) deleteTransaction(t.id); }}
                                        className="text-red-500 hover:text-red-700 flex items-center gap-1 bg-red-50 hover:bg-red-100 px-2 py-1 rounded transition-colors"
                                      >
                                          <TrashIcon className="w-3 h-3" />
                                          <span className="text-xs font-bold">Delete</span>
                                      </button>
                                  </td>
                              </tr>
                          );
                      })
                  )}
              </tbody>
          </table>
      </div>

      {/* Bulk Action Sticky Footer */}
      {selectedTxIds.length > 0 && (
          <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl z-40 flex items-center gap-6 animate-bounce-in">
              <span className="text-sm font-bold">{selectedTxIds.length} Selected</span>
              <div className="h-4 w-px bg-slate-700"></div>
              <div className="flex gap-2">
                  {/* Conditional Rendering: Only show Approve if PENDING items are selected */}
                  {hasPendingSelection && (
                    <button onClick={executeBulkApprove} className="text-xs font-bold bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded transition-colors">
                        Approve Selected
                    </button>
                  )}
                  
                  <button onClick={executeBulkDelete} className="text-xs font-bold bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded transition-colors">
                      Delete Selected
                  </button>
              </div>
              <button onClick={() => setSelectedTxIds([])} className="ml-2 text-slate-400 hover:text-white">✕</button>
          </div>
      )}

      {/* --- EDIT MODAL --- */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-gray-100 bg-slate-900 text-white flex justify-between items-center">
                    <div>
                        <h3 className="font-bold text-lg">Edit Transaction</h3>
                        <p className="text-xs text-slate-400">ID: {editingTx.id}</p>
                    </div>
                    <button onClick={() => setEditingTx(null)} className="bg-slate-800 p-1.5 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto space-y-4">
                    {/* Date & Time */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Date & Time</label>
                        <input 
                            type="datetime-local" 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            value={editTimestampLocal}
                            onChange={e => setEditTimestampLocal(e.target.value)}
                        />
                    </div>

                    {/* Staff Selection */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Staff Member</label>
                        <select 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                            value={editForm.staffId}
                            onChange={e => setEditForm({...editForm, staffId: e.target.value})}
                        >
                            {staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                        </select>
                    </div>

                    {/* Services Multi-Select Visual */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Services Performed</label>
                        <div className="border border-slate-300 rounded-lg p-2 max-h-32 overflow-y-auto space-y-1">
                            {allServices.map(srv => {
                                const isSelected = editForm.services?.some(s => s.id === srv.id);
                                return (
                                    <label key={srv.id} className={`flex items-center gap-2 p-2 rounded cursor-pointer text-sm ${isSelected ? 'bg-blue-50 border border-blue-100' : 'hover:bg-slate-50'}`}>
                                        <input 
                                            type="checkbox" 
                                            checked={isSelected || false}
                                            onChange={() => toggleServiceInEdit(srv.id, srv.name, srv.price)}
                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span>{srv.icon} {srv.name}</span>
                                        <span className="ml-auto text-slate-400 text-xs">{currency}{srv.price}</span>
                                    </label>
                                )
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Amount */}
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount ({currency})</label>
                            <input 
                                type="number" 
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={editForm.amount}
                                onChange={e => setEditForm({...editForm, amount: parseFloat(e.target.value)})}
                            />
                        </div>

                        {/* Payment Method */}
                        <div>
                             <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Payment Via</label>
                             <select 
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                value={editForm.paymentMethod}
                                onChange={e => setEditForm({...editForm, paymentMethod: e.target.value as any})}
                             >
                                 <option value="CASH">Cash</option>
                                 <option value="BKASH">bKash</option>
                                 <option value="NAGAD">Nagad</option>
                                 <option value="CARD">Card</option>
                             </select>
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Transaction Status</label>
                        <div className="flex gap-2">
                            {['PENDING', 'APPROVED', 'REJECTED'].map(st => (
                                <button
                                    key={st}
                                    onClick={() => setEditForm({...editForm, status: st as any})}
                                    className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${editForm.status === st 
                                        ? (st === 'APPROVED' ? 'bg-blue-600 text-white border-blue-600' : st === 'PENDING' ? 'bg-orange-500 text-white border-orange-500' : 'bg-red-600 text-white border-red-600')
                                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {st}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button onClick={() => setEditingTx(null)} className="px-4 py-2 text-slate-500 font-bold hover:text-slate-700 text-sm">Cancel</button>
                    <button onClick={handleSaveEdit} className="px-6 py-2 bg-slate-900 text-white font-bold rounded-lg shadow hover:bg-slate-800 transition-colors text-sm">Save Changes</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default TransactionLogs;
