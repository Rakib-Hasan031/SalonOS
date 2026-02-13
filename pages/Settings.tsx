
import React, { useState } from 'react';
import { useStore } from '../services/mockStore';
import { WifiIcon, DeviceMobileIcon, AdjustmentsIcon, WalletIcon } from '../components/icons';

const Settings: React.FC = () => {
  const { shopSettings, updateShopSettings } = useStore();
  
  // Local state for form
  const [form, setForm] = useState(shopSettings);
  const [isSaved, setIsSaved] = useState(false);

  // Modal State
  const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);
  const [wifiForm, setWifiForm] = useState({ ssid: '', password: '' });
  const [isDetecting, setIsDetecting] = useState(false);

  const handleSave = () => {
    updateShopSettings(form);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const openWifiModal = () => {
    setWifiForm({ ssid: form.wifiSSID, password: form.wifiPassword || '' });
    setIsWifiModalOpen(true);
  };

  const handleWifiAutoDetect = () => {
    setIsDetecting(true);
    // Simulate detecting browser connection
    setTimeout(() => {
      setWifiForm({ ...wifiForm, ssid: 'Dhaka_FiberNet_5G' }); // Simulated Detected Network
      setIsDetecting(false);
    }, 1500);
  };

  const saveWifiConfig = () => {
    setForm({ ...form, wifiSSID: wifiForm.ssid, wifiPassword: wifiForm.password });
    setIsWifiModalOpen(false);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const imageUrl = URL.createObjectURL(file);
      setForm({...form, shopLogoUrl: imageUrl});
    }
  };

  const detectLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setForm({
            ...form,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          alert("Location detected! Click 'Save Changes' to apply.");
        },
        (error) => {
          alert("Error detecting location. Please ensure location permissions are enabled.");
          console.error(error);
        }
      );
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 border-b border-gray-200 pb-4">
        <div className="p-2 bg-slate-900 rounded-lg text-white">
          <AdjustmentsIcon className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Settings</h2>
          <p className="text-slate-500">Configure Security, Connectivity & Shop Profile.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Module A: Digital Hazira Configuration */}
        <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <WifiIcon className="w-5 h-5 text-blue-600" />
              Digital Hazira (Security)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              These settings control the "Clock-In" validation for the Staff Terminal.
            </p>
          </div>
          
          <div className="p-6 space-y-6">
            {/* SSID Display & Configure Button */}
            <div>
              <div className="flex justify-between items-center mb-2">
                 <label className="block text-sm font-bold text-slate-700">Authorized Shop Wi-Fi</label>
                 <button 
                   onClick={openWifiModal}
                   className="text-xs bg-blue-50 text-blue-600 font-bold px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors border border-blue-100"
                 >
                   ⚙️ Configure Network
                 </button>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${form.wifiSSID ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                  <div>
                      <p className="text-sm font-bold text-slate-800">{form.wifiSSID || 'Not Configured'}</p>
                      <p className="text-[10px] text-slate-400">
                          {form.wifiPassword ? 'Password Set •••••••' : 'Open Network'}
                      </p>
                  </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">
                Staff apps will only unlock when connected to this exact network.
              </p>
            </div>

            {/* Geofence */}
            <div>
              <div className="flex justify-between items-center mb-2">
                 <label className="block text-sm font-bold text-slate-700">Shop Location (Geofence)</label>
                 <button 
                   onClick={detectLocation}
                   className="text-xs bg-blue-50 text-blue-600 font-bold px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                 >
                   📍 Detect My Location
                 </button>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-slate-500 uppercase font-bold">Latitude</span>
                  <input 
                    type="number" 
                    step="0.0001"
                    value={form.latitude}
                    onChange={e => setForm({...form, latitude: parseFloat(e.target.value)})}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1 font-mono"
                  />
                </div>
                <div>
                  <span className="text-xs text-slate-500 uppercase font-bold">Longitude</span>
                  <input 
                    type="number" 
                    step="0.0001"
                    value={form.longitude}
                    onChange={e => setForm({...form, longitude: parseFloat(e.target.value)})}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm mt-1 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Radius */}
            <div>
               <label className="block text-sm font-bold text-slate-700 mb-2">Allowed Radius (Meters)</label>
               <input 
                  type="number" 
                  value={form.geofenceRadius}
                  onChange={e => setForm({...form, geofenceRadius: parseFloat(e.target.value)})}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Maximum distance a staff member can be from the center point to clock in.
                </p>
            </div>
          </div>
        </div>

        {/* General Shop Profile */}
        <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 bg-slate-50">
             <h3 className="font-bold text-slate-800 flex items-center gap-2">
               <DeviceMobileIcon className="w-5 h-5 text-purple-600" />
               General Info
             </h3>
          </div>
          <div className="p-6 space-y-4">
             <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Shop Name</label>
                <input 
                  type="text" 
                  value={form.shopName}
                  onChange={e => setForm({...form, shopName: e.target.value})}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                />
             </div>

             {/* Logo Upload */}
             <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Shop Logo</label>
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                        {form.shopLogoUrl ? (
                            <img src={form.shopLogoUrl} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                            <span className="text-2xl text-slate-300">📷</span>
                        )}
                    </div>
                    <label className="bg-white border border-slate-300 text-slate-600 text-xs font-bold px-3 py-1.5 rounded cursor-pointer hover:bg-slate-50 transition-colors">
                        Upload Logo
                        <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                    </label>
                </div>
             </div>

             {/* Currency Selector */}
             <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Currency Symbol</label>
                <select 
                   value={form.currency}
                   onChange={e => setForm({...form, currency: e.target.value})}
                   className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                >
                    <option value="৳">৳ (BDT)</option>
                    <option value="$">$ (USD)</option>
                    <option value="€">€ (EUR)</option>
                    <option value="£">£ (GBP)</option>
                    <option value="₹">₹ (INR)</option>
                    <option value="¥">¥ (JPY)</option>
                    <option value="AED">AED</option>
                    <option value="SAR">SAR</option>
                </select>
             </div>
             
             <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <h4 className="font-bold text-blue-800 text-sm mb-1">Configuration Preview</h4>
                <div className="text-xs text-blue-700 space-y-1 font-mono">
                   <p>SSID: <span className="font-bold">{form.wifiSSID}</span></p>
                   <p>GPS: <span className="font-bold">{form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}</span></p>
                   <p>Radius: <span className="font-bold">{form.geofenceRadius}m</span></p>
                   <p>Currency: <span className="font-bold">{form.currency}</span></p>
                </div>
             </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <button 
          onClick={handleSave}
          className={`px-8 py-3 rounded-xl font-bold text-white transition-all shadow-lg ${isSaved ? 'bg-green-600 hover:bg-green-700' : 'bg-slate-900 hover:bg-slate-800'}`}
        >
          {isSaved ? 'Settings Saved! ✓' : 'Save Changes'}
        </button>
      </div>

      {/* --- WIFI CONFIGURATION MODAL --- */}
      {isWifiModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                  <div className="p-5 border-b border-gray-100 bg-slate-900 text-white flex justify-between items-center">
                      <h3 className="font-bold text-lg">Configure Shop Wi-Fi</h3>
                      <button onClick={() => setIsWifiModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
                  </div>
                  
                  <div className="p-6 space-y-6">
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-center">
                          <p className="text-xs text-blue-800 mb-3">Connect to your shop's Wi-Fi on this device, then click below to auto-fill.</p>
                          <button 
                            onClick={handleWifiAutoDetect}
                            disabled={isDetecting}
                            className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg text-sm hover:bg-blue-700 flex justify-center items-center gap-2"
                          >
                             {isDetecting ? (
                                <>
                                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Scanning Network...
                                </>
                             ) : (
                                "📡 Auto-Detect Current Network"
                             )}
                          </button>
                      </div>

                      <div className="space-y-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Network Name (SSID)</label>
                              <input 
                                type="text" 
                                value={wifiForm.ssid} 
                                onChange={e => setWifiForm({...wifiForm, ssid: e.target.value})}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                placeholder="e.g. Salon_5G"
                              />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Wi-Fi Password (Optional)</label>
                              <input 
                                type="password" 
                                value={wifiForm.password} 
                                onChange={e => setWifiForm({...wifiForm, password: e.target.value})}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                placeholder="••••••••"
                              />
                              <p className="text-[10px] text-slate-400 mt-1">Saved for administrative reference.</p>
                          </div>
                      </div>
                  </div>

                  <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                      <button onClick={() => setIsWifiModalOpen(false)} className="px-4 py-2 text-slate-500 font-bold hover:text-slate-700 text-sm">Cancel</button>
                      <button onClick={saveWifiConfig} className="px-6 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 text-sm">Update Network</button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default Settings;
