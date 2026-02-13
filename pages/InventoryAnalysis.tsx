
import React, { useState } from 'react';
import { useStore } from '../services/mockStore';
import { ExclamationIcon, ClipboardListIcon, ChartBarIcon, SparklesIcon, PlusIcon, PencilIcon, ArchiveIcon, MinusIcon } from '../components/icons';
import { InventoryItem } from '../types';

const InventoryAnalysis: React.FC = () => {
  const { inventory, runPilferageCheck, alerts, addInventoryItem, updateInventoryItem, deleteInventoryItem, restockItem, updateInventory, shopSettings } = useStore();
  const currency = shopSettings.currency;
  
  // State for Audit
  const [auditItem, setAuditItem] = useState<string | null>(null);
  const [manualAuditInput, setManualAuditInput] = useState<number>(0);

  // State for Usage Log (Manual Deduct)
  const [usageItem, setUsageItem] = useState<string | null>(null);
  const [usageAmount, setUsageAmount] = useState<number>(0);

  // State for Add/Edit Modal
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemForm, setItemForm] = useState<Partial<InventoryItem>>({});

  // State for Restock Modal
  const [restockTarget, setRestockTarget] = useState<InventoryItem | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(0);

  // --- Handlers ---
  const handleAudit = (itemId: string) => {
    // Note: manualAuditInput is now the PHYSICAL COUNT found on shelf
    runPilferageCheck(itemId, manualAuditInput);
    setAuditItem(null);
    setManualAuditInput(0);
  };

  const handleLogUsage = (itemId: string) => {
      if (usageAmount > 0) {
          updateInventory(itemId, usageAmount);
          setUsageItem(null);
          setUsageAmount(0);
      }
  };

  const openAddModal = () => {
      setEditingItem(null);
      // Initialize with defaults to ensure validation passes even if user doesn't touch dropdowns
      setItemForm({
          unit: 'pcs',
          yieldRatio: 1,
          lowStockThreshold: 10,
          totalStock: 0,
          costPerUnit: 0
      });
      setIsItemModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
      setEditingItem(item);
      setItemForm(item);
      setIsItemModalOpen(true);
  };

  const handleSaveItem = () => {
      if (!itemForm.name) {
          alert("Please enter an item name.");
          return;
      }
      
      const unit = itemForm.unit || 'pcs'; // Fallback default

      if (editingItem) {
          updateInventoryItem(editingItem.id, itemForm);
      } else {
          const newItem: InventoryItem = {
              id: Date.now().toString(),
              name: itemForm.name,
              unit: unit,
              totalStock: itemForm.totalStock || 0,
              costPerUnit: itemForm.costPerUnit || 0,
              yieldRatio: itemForm.yieldRatio || 1,
              loggedConsumption: 0,
              lowStockThreshold: itemForm.lowStockThreshold || 10
          };
          addInventoryItem(newItem);
      }
      setIsItemModalOpen(false);
  };

  const handleRestock = () => {
      if (restockTarget && restockAmount > 0) {
          restockItem(restockTarget.id, restockAmount);
          setRestockTarget(null);
          setRestockAmount(0);
      }
  };


  // --- KPI Calculations ---
  const totalValue = inventory.reduce((acc, item) => acc + (item.totalStock * item.costPerUnit), 0);
  const criticalItems = inventory.filter(i => (i.totalStock - i.loggedConsumption) < (i.lowStockThreshold || 5)).length;
  const totalPilferageAlerts = alerts.length;
  const mostConsumed = [...inventory].sort((a, b) => b.loggedConsumption - a.loggedConsumption)[0];

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center mb-2">
         <div>
            <h2 className="text-2xl font-bold text-slate-800">Inventory Management System</h2>
            <p className="text-slate-500">Track stock, restock supplies, and prevent "Churi" (theft).</p>
         </div>
         <div className="mt-4 md:mt-0 flex gap-3">
             <button 
                onClick={openAddModal}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center gap-2 shadow-lg"
             >
                <PlusIcon className="w-4 h-4" />
                Add Item
             </button>
         </div>
      </header>

      {/* Quick Overview Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         {/* Tile 1: Total Value */}
         <div className="bg-white p-5 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="flex justify-between items-start">
               <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Inventory Value</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{currency}{totalValue.toLocaleString()}</p>
               </div>
               <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <ChartBarIcon className="w-5 h-5" />
               </div>
            </div>
            <div className="w-full bg-slate-100 h-1.5 mt-4 rounded-full overflow-hidden">
               <div className="bg-blue-600 h-full w-[75%]"></div>
            </div>
         </div>

         {/* Tile 2: Critical Stock */}
         <div className="bg-white p-5 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="flex justify-between items-start">
               <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Low Stock Items</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{criticalItems}</p>
               </div>
               <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                  <ExclamationIcon className="w-5 h-5" />
               </div>
            </div>
            <p className="text-xs text-red-600 mt-4 font-bold">Restock needed soon</p>
         </div>

         {/* Tile 3: Pilferage Alerts */}
         <div className="bg-white p-5 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="flex justify-between items-start">
               <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pilferage Alerts</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{totalPilferageAlerts}</p>
               </div>
               <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                  <SparklesIcon className="w-5 h-5" />
               </div>
            </div>
            <p className="text-xs text-slate-500 mt-4">Last 30 days</p>
         </div>

         {/* Tile 4: Top Consumption */}
         <div className="bg-white p-5 rounded-xl border border-slate-200 shadow hover:shadow-md transition-shadow flex flex-col justify-between">
             <div className="flex justify-between items-start">
               <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Top Consumed</p>
                  <p className="text-lg font-bold text-slate-900 mt-1 truncate max-w-[120px]" title={mostConsumed?.name}>
                      {mostConsumed?.name || 'N/A'}
                  </p>
               </div>
               <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                  <ClipboardListIcon className="w-5 h-5" />
               </div>
            </div>
            <p className="text-xs text-slate-500 mt-4">
                {mostConsumed ? `${mostConsumed.loggedConsumption.toFixed(1)} ${mostConsumed.unit} used` : 'No data'}
            </p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Inventory Table */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
               <h3 className="font-bold text-slate-800">Live Stock Levels</h3>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50">
                <tr className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Item Details</th>
                    <th className="py-3 px-4">Stock Level</th>
                    <th className="py-3 px-4 text-center">Value</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                {inventory.map((item) => {
                    const stock = item.totalStock - item.loggedConsumption;
                    const stockPercent = Math.min((stock / item.totalStock) * 100, 100);
                    const value = stock * item.costPerUnit;
                    const isLow = stock < (item.lowStockThreshold || 5);

                    return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                            <p className="font-bold text-slate-800">{item.name}</p>
                            <p className="text-xs text-slate-500">Yield: {item.yieldRatio} uses/{item.unit}</p>
                            {isLow && <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1 rounded">LOW STOCK</span>}
                        </td>
                        <td className="py-3 px-4 w-1/3">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="font-mono text-slate-700">{stock.toFixed(2)} {item.unit}</span>
                                <span className="text-slate-400">Target: {item.totalStock}</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full rounded-full ${isLow ? 'bg-red-500' : stock < (item.totalStock * 0.5) ? 'bg-yellow-500' : 'bg-green-500'}`} 
                                    style={{ width: `${stockPercent}%` }}
                                ></div>
                            </div>
                        </td>
                        <td className="py-3 px-4 text-center text-sm text-slate-600 font-mono">
                            {currency}{value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </td>
                        <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1 relative">
                                {/* AUDIT POPUP */}
                                {auditItem === item.id && (
                                    <div className="flex items-center gap-1 bg-white border border-red-200 rounded p-1 shadow-lg absolute right-0 z-20 top-full mt-1 w-48">
                                        <input 
                                            type="number" 
                                            className="w-20 border border-slate-300 rounded px-1 py-1 text-xs outline-none font-bold" 
                                            placeholder="Phy. Count"
                                            autoFocus
                                            value={manualAuditInput}
                                            onChange={(e) => setManualAuditInput(parseFloat(e.target.value))}
                                        />
                                        <button onClick={() => handleAudit(item.id)} className="bg-red-600 text-white text-xs px-2 py-1 rounded font-bold">Audit</button>
                                        <button onClick={() => setAuditItem(null)} className="text-slate-400 px-1">✕</button>
                                    </div>
                                )}

                                {/* USAGE LOG POPUP */}
                                {usageItem === item.id && (
                                    <div className="flex items-center gap-1 bg-white border border-blue-200 rounded p-1 shadow-lg absolute right-0 z-20 top-full mt-1 w-48">
                                        <input 
                                            type="number" 
                                            className="w-20 border border-slate-300 rounded px-1 py-1 text-xs outline-none font-bold" 
                                            placeholder="Used Qty"
                                            autoFocus
                                            value={usageAmount}
                                            onChange={(e) => setUsageAmount(parseFloat(e.target.value))}
                                        />
                                        <button onClick={() => handleLogUsage(item.id)} className="bg-blue-600 text-white text-xs px-2 py-1 rounded font-bold">Log</button>
                                        <button onClick={() => setUsageItem(null)} className="text-slate-400 px-1">✕</button>
                                    </div>
                                )}

                                <button 
                                    onClick={() => { setAuditItem(item.id); setManualAuditInput(0); setUsageItem(null); }}
                                    title="Audit Stock (Detect Theft)"
                                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
                                >
                                    <ExclamationIcon className="w-4 h-4" />
                                </button>
                                
                                <button 
                                    onClick={() => { setUsageItem(item.id); setUsageAmount(0); setAuditItem(null); }}
                                    title="Log Manual Usage"
                                    className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded"
                                >
                                    <MinusIcon className="w-4 h-4" />
                                </button>

                                <button 
                                    onClick={() => setRestockTarget(item)}
                                    title="Restock Item"
                                    className="p-1.5 text-slate-500 hover:text-green-600 hover:bg-green-50 rounded"
                                >
                                    <ArchiveIcon className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => openEditModal(item)}
                                    title="Edit Item"
                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                                >
                                    <PencilIcon className="w-4 h-4" />
                                </button>
                            </div>
                        </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
            </div>
        </div>

        {/* Alert History */}
        <div className="bg-white p-6 rounded-xl shadow border border-slate-200 flex flex-col h-full">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <ExclamationIcon className="w-5 h-5 text-red-500" />
                Discrepancy History
            </h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
                {alerts.length === 0 ? (
                    <div className="text-center py-10">
                        <p className="text-slate-400 italic text-sm">No pilferage alerts recorded.</p>
                        <p className="text-xs text-slate-300 mt-1">System is healthy.</p>
                    </div>
                ) : (
                    alerts.map(alert => (
                        <div key={alert.id} className={`p-4 rounded-lg border-l-4 shadow-sm ${alert.severity === 'HIGH' ? 'bg-red-50 border-red-500' : 'bg-orange-50 border-orange-400'}`}>
                            <div className="flex justify-between items-start">
                                <h4 className="font-bold text-slate-800 text-sm">{alert.itemName}</h4>
                                <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-sm">{new Date(alert.timestamp).toLocaleDateString()}</span>
                            </div>
                            <div className="mt-2 text-xs grid grid-cols-2 gap-2 text-slate-600">
                                <div>
                                    <span className="block text-slate-400">System Logged</span>
                                    <span className="font-mono font-medium">{alert.expectedUsage.toFixed(2)} units</span>
                                </div>
                                <div>
                                    <span className="block text-slate-400">Actual Usage</span>
                                    <span className="font-mono font-bold text-slate-900">{alert.actualUsage.toFixed(2)} units</span>
                                </div>
                            </div>
                             <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between items-center">
                                <span className={`text-xs font-bold uppercase tracking-wide flex items-center gap-1 ${alert.severity === 'HIGH' ? 'text-red-700' : 'text-orange-700'}`}>
                                    <span className="w-2 h-2 rounded-full bg-current"></span>
                                    {alert.severity} Theft Alert
                                </span>
                                <span className="text-xs font-bold text-red-600">
                                    Missing: {alert.discrepancy.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
      </div>

      {/* --- ADD/EDIT ITEM MODAL --- */}
      {isItemModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                  <div className="p-4 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
                      <h3 className="font-bold text-lg text-slate-800">{editingItem ? 'Edit Item' : 'Add New Inventory'}</h3>
                      <button onClick={() => setIsItemModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                  </div>
                  <div className="p-6 space-y-4">
                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Item Name</label>
                          <input type="text" className="w-full border rounded px-3 py-2 text-sm" value={itemForm.name || ''} onChange={e => setItemForm({...itemForm, name: e.target.value})} placeholder="e.g. Shaving Cream" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Unit</label>
                              <select className="w-full border rounded px-3 py-2 text-sm bg-white" value={itemForm.unit || 'pcs'} onChange={e => setItemForm({...itemForm, unit: e.target.value})}>
                                  <option value="pcs">Pieces</option>
                                  <option value="bottle">Bottle</option>
                                  <option value="kit">Kit</option>
                                  <option value="kg">Kg</option>
                                  <option value="ml">mL</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cost Per Unit</label>
                              <input type="number" className="w-full border rounded px-3 py-2 text-sm" value={itemForm.costPerUnit || ''} onChange={e => setItemForm({...itemForm, costPerUnit: parseFloat(e.target.value)})} />
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Initial Stock</label>
                              {/* REMOVED disabled={!!editingItem} as requested */}
                              <input type="number" className="w-full border rounded px-3 py-2 text-sm bg-white" value={itemForm.totalStock || 0} onChange={e => setItemForm({...itemForm, totalStock: parseFloat(e.target.value)})} />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Yield Ratio</label>
                              <input type="number" className="w-full border rounded px-3 py-2 text-sm" value={itemForm.yieldRatio || ''} onChange={e => setItemForm({...itemForm, yieldRatio: parseFloat(e.target.value)})} placeholder="Uses per unit" />
                          </div>
                      </div>

                      {/* Yield Ratio Helper Text */}
                      <div className="bg-blue-50 p-2 rounded border border-blue-100 text-[10px] text-blue-700">
                          <span className="font-bold">What is Yield Ratio?</span> <br/>
                          How many services can be done with 1 unit? <br/>
                          <i>Example: 1 Bottle of Shampoo = 50 Hairwashes. Ratio = 50.</i>
                      </div>

                      <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Low Stock Threshold</label>
                          <input type="number" className="w-full border rounded px-3 py-2 text-sm" value={itemForm.lowStockThreshold || ''} onChange={e => setItemForm({...itemForm, lowStockThreshold: parseFloat(e.target.value)})} />
                      </div>

                      <div className="flex gap-3 mt-4">
                          {editingItem && (
                              <button 
                                onClick={() => { if(window.confirm("Delete item?")) { deleteInventoryItem(editingItem.id); setIsItemModalOpen(false); }}}
                                className="px-4 py-2 text-red-500 border border-red-200 rounded-lg hover:bg-red-50 font-bold text-sm"
                              >
                                  Delete
                              </button>
                          )}
                          <button onClick={handleSaveItem} className="flex-1 bg-slate-900 text-white font-bold py-2 rounded-lg hover:bg-slate-800 text-sm">Save Item</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- RESTOCK MODAL --- */}
      {restockTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
                   <div className="p-6 text-center">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <ArchiveIcon className="w-6 h-6 text-green-600" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-800">Restock {restockTarget.name}</h3>
                      <p className="text-sm text-slate-500 mb-6">Add new supplies to inventory.</p>
                      
                      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
                           <div className="flex justify-between mb-2">
                               <span className="text-xs font-bold text-slate-500">Current Stock</span>
                               <span className="text-xs font-mono font-bold">{(restockTarget.totalStock - restockTarget.loggedConsumption).toFixed(2)} {restockTarget.unit}</span>
                           </div>
                           <label className="block text-left text-xs font-bold text-slate-500 uppercase mb-1">Add Amount</label>
                           <input 
                                type="number" 
                                className="w-full border border-slate-300 rounded px-3 py-2 text-lg font-bold text-center focus:ring-2 focus:ring-green-500 outline-none" 
                                autoFocus
                                value={restockAmount}
                                onChange={e => setRestockAmount(parseFloat(e.target.value))}
                           />
                           <div className="mt-2 text-right text-xs text-slate-400">
                               Est. Cost: {currency}{(restockAmount * restockTarget.costPerUnit).toLocaleString()}
                           </div>
                      </div>
                      
                      <div className="flex gap-3">
                          <button onClick={() => setRestockTarget(null)} className="flex-1 py-2 text-slate-500 font-bold hover:bg-slate-50 rounded-lg text-sm">Cancel</button>
                          <button onClick={handleRestock} className="flex-1 py-2 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 text-sm">Confirm Restock</button>
                      </div>
                   </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default InventoryAnalysis;
