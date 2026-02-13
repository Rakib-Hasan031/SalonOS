
import React, { useState } from 'react';
import { useStore } from '../services/mockStore';
import { Service } from '../types';

const AdminManagement: React.FC = () => {
  const { services, addService, deleteService, shopSettings } = useStore();
  const currency = shopSettings.currency;

  // Form State for Service
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceIcon, setNewServiceIcon] = useState('✂️');

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName || !newServicePrice) return;

    const newService: Service = {
      id: Date.now().toString(),
      name: newServiceName,
      price: parseFloat(newServicePrice),
      icon: newServiceIcon,
      consumables: []
    };

    addService(newService);
    setNewServiceName('');
    setNewServicePrice('');
    setNewServiceIcon('✂️');
  };

  const SERVICE_ICONS = ['✂️', '🪒', '🚿', '💆‍♂️', '💅', '🧴', '🔥', '🎨', '👀'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div>
           <h2 className="text-2xl font-bold text-slate-900">Service Menu</h2>
           <p className="text-slate-500">Configure the services and pricing available on the Staff Terminal.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Service List */}
          <div className="md:col-span-2 bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
               <h3 className="font-bold text-slate-800">Active Service Menu</h3>
               <p className="text-sm text-slate-500">Services visible to staff.</p>
            </div>
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
                <tr>
                   <th className="p-4">Service</th>
                   <th className="p-4">Price</th>
                   <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-medium text-slate-800 flex items-center gap-3">
                        <span className="text-2xl bg-slate-100 w-10 h-10 flex items-center justify-center rounded-full shadow-sm">{s.icon}</span>
                        {s.name}
                    </td>
                    <td className="p-4 text-slate-600 font-mono">{currency}{s.price}</td>
                    <td className="p-4 text-right">
                       <button 
                         onClick={() => deleteService(s.id)}
                         className="text-red-500 hover:text-red-700 text-sm font-medium hover:bg-red-50 px-3 py-1 rounded transition-colors"
                       >
                         Delete
                       </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Service Form */}
          <div className="bg-white p-6 rounded-xl shadow border border-slate-200 h-fit">
             <h3 className="font-bold text-slate-800 mb-4">Add New Service</h3>
             <form onSubmit={handleAddService} className="space-y-4">
                <div>
                   <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Service Name</label>
                   <input 
                     type="text" 
                     className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-slate-800 outline-none transition-shadow shadow-sm"
                     placeholder="e.g. Beard Trim"
                     value={newServiceName}
                     onChange={e => setNewServiceName(e.target.value)}
                   />
                </div>
                <div>
                   <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Price ({currency})</label>
                   <input 
                     type="number" 
                     className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-slate-800 outline-none transition-shadow shadow-sm"
                     placeholder="100"
                     value={newServicePrice}
                     onChange={e => setNewServicePrice(e.target.value)}
                   />
                </div>
                <div>
                   <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Icon (Emoji)</label>
                   <div className="grid grid-cols-5 gap-2">
                      {SERVICE_ICONS.map(icon => (
                        <button 
                          key={icon}
                          type="button"
                          onClick={() => setNewServiceIcon(icon)}
                          className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all ${newServiceIcon === icon ? 'bg-slate-800 text-white scale-110 shadow-lg' : 'bg-slate-50 hover:bg-slate-200 text-slate-600 shadow-sm'}`}
                        >
                          {icon}
                        </button>
                      ))}
                   </div>
                </div>
                <button type="submit" className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-300/50">
                  Add Service
                </button>
             </form>
          </div>
        </div>
    </div>
  );
};

export default AdminManagement;
