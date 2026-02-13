
import React, { useState, useEffect } from 'react';
import { useStore } from '../services/mockStore';
import { getDistanceFromLatLonInMeters } from '../services/logic';
import { Staff, Service, PaymentMethod } from '../types';
import { WifiIcon, ArrowLeftIcon, CutIcon } from '../components/icons';
import { useNavigate } from 'react-router-dom';

type Step = 'SELECT_STAFF' | 'SELECT_SERVICE' | 'PAYMENT_DETAILS' | 'CONFIRMATION' | 'LOCKED';

const StaffTerminalSimulator: React.FC = () => {
  const { staff, services, addTransaction, clockInStaff, shopSettings, auth } = useStore();
  const currency = shopSettings.currency;
  
  const [currentStep, setCurrentStep] = useState<Step>('LOCKED');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  
  // Multi-Service Selection State
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  
  const navigate = useNavigate();
  
  // Payment State
  const [customPrice, setCustomPrice] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');

  // Simulation State
  const [simulatedLat, setSimulatedLat] = useState(shopSettings.latitude);
  const [simulatedLon, setSimulatedLon] = useState(shopSettings.longitude);
  const [simulatedSSID, setSimulatedSSID] = useState(shopSettings.wifiSSID);
  const [isHaziraVerified, setIsHaziraVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Module A: Digital Hazira Logic
  useEffect(() => {
    const checkHazira = () => {
      const distance = getDistanceFromLatLonInMeters(
        simulatedLat, simulatedLon, 
        shopSettings.latitude, shopSettings.longitude
      );
      
      const isGeofenceOk = distance <= shopSettings.geofenceRadius;
      const isSsidOk = simulatedSSID === shopSettings.wifiSSID;

      if (isGeofenceOk && isSsidOk) {
        setIsHaziraVerified(true);
        if (currentStep === 'LOCKED') {
            // AUTH REDIRECTION LOGIC
            if (auth.userRole === 'STAFF' && auth.currentUser) {
                // Skip Step 1
                handleStaffSelect(auth.currentUser);
            } else {
                setCurrentStep('SELECT_STAFF');
            }
        }
        setErrorMsg('');
      } else {
        setIsHaziraVerified(false);
        setCurrentStep('LOCKED');
        // IMPROVED ERROR MESSAGING
        if (!isGeofenceOk) {
            setErrorMsg(`⛔ You are ${Math.round(distance)}m away from the shop. Please move inside the shop premise.`);
        } else if (!isSsidOk) {
            setErrorMsg(`📶 Wrong Wi-Fi Network. Please disconnect and connect to "${shopSettings.wifiSSID}".`);
        }
      }
    };
    checkHazira();
  }, [simulatedLat, simulatedLon, simulatedSSID, shopSettings, auth.userRole]); // Dependency added for auth

  // Handlers
  const handleStaffSelect = (s: Staff) => {
    if (!s.isClockedIn) {
       clockInStaff(s.id);
    }
    setSelectedStaff(s);
    setSelectedServices([]); // Reset services on new staff selection
    setCurrentStep('SELECT_SERVICE');
  };

  const toggleServiceSelect = (s: Service) => {
    const exists = selectedServices.find(srv => srv.id === s.id);
    if (exists) {
        setSelectedServices(selectedServices.filter(srv => srv.id !== s.id));
    } else {
        setSelectedServices([...selectedServices, s]);
    }
  };

  const proceedToPayment = () => {
    if (selectedServices.length === 0) return;
    
    // Calculate total price
    const total = selectedServices.reduce((acc, s) => acc + s.price, 0);
    setCustomPrice(total);
    setPaymentMethod('CASH');
    setCurrentStep('PAYMENT_DETAILS');
  };

  const handleFinalConfirm = () => {
    if (!selectedStaff || selectedServices.length === 0) return;
    
    const originalTotal = selectedServices.reduce((acc, s) => acc + s.price, 0);

    const newTx = {
      id: Date.now().toString(),
      staffId: selectedStaff.id,
      services: selectedServices.map(s => ({ id: s.id, name: s.name, price: s.price })),
      timestamp: new Date().toISOString(),
      amount: customPrice,
      originalAmount: originalTotal,
      status: 'PENDING' as const,
      paymentMethod: paymentMethod
    };

    addTransaction(newTx);
    setCurrentStep('CONFIRMATION');
    setTimeout(() => {
       // Loop back logic
       if (auth.userRole === 'STAFF') {
           setSelectedServices([]);
           setCurrentStep('SELECT_SERVICE'); // Stay on service selection for speed
       } else {
           setSelectedStaff(null);
           setSelectedServices([]);
           setCurrentStep('SELECT_STAFF');
       }
    }, 2500);
  };

  const handleCancel = () => {
      if (auth.userRole === 'STAFF') {
          navigate('/'); // Go back to personal dashboard
      } else {
          setCurrentStep('SELECT_STAFF');
      }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      {/* Simulation Controls (Top Bar) */}
      <div className="bg-gray-800 p-2 text-xs flex items-center justify-between border-b border-gray-700">
        <div className="flex gap-4">
          <label className="flex items-center gap-1 text-gray-300">
            Lat: <input type="number" step="0.0001" value={simulatedLat} onChange={e => setSimulatedLat(parseFloat(e.target.value))} className="bg-gray-700 text-white w-20 px-1 rounded border-none" />
          </label>
          <label className="flex items-center gap-1 text-gray-300">
            SSID: <select value={simulatedSSID} onChange={e => setSimulatedSSID(e.target.value)} className="bg-gray-700 text-white px-1 rounded border-none">
               <option value={shopSettings.wifiSSID}>{shopSettings.wifiSSID}</option>
               <option value="Guest_Wifi">Guest_Wifi</option>
               <option value="Mobile_Data">Mobile_Data</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-4">
            <div className={`px-2 py-0.5 rounded text-[10px] font-bold ${isHaziraVerified ? 'bg-green-600' : 'bg-red-600'}`}>
                {isHaziraVerified ? 'HAZIRA OK' : 'HAZIRA FAIL'}
            </div>
            <button 
                onClick={() => navigate('/')} 
                className="flex items-center gap-1 bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-white font-bold transition-colors"
            >
                <ArrowLeftIcon className="w-3 h-3" />
                Exit Simulator
            </button>
        </div>
      </div>

      {/* Main Terminal UI */}
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full relative">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4">
          <h1 className="text-xl font-bold tracking-wider">{shopSettings.shopName || "SALON OS"}</h1>
          <div className="flex items-center gap-2">
             <WifiIcon className={`w-5 h-5 ${isHaziraVerified ? 'text-green-400' : 'text-red-500'}`} />
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-4 flex flex-col justify-center">
            
            {/* SCREEN: LOCKED / HAZIRA UI */}
            {currentStep === 'LOCKED' && (
               <div className="bg-gray-800 rounded-xl p-6 text-center border-2 border-dashed border-gray-600 relative overflow-hidden">
                  <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl text-gray-400">📍</div>
                  <h3 className="font-bold text-lg mb-2">Terminal Locked</h3>
                  <p className="text-sm text-gray-400 mb-4">{errorMsg || "Verifying security protocols..."}</p>
                  
                  <div className="flex justify-center gap-4 text-xs text-gray-500">
                     <div className="flex items-center gap-1">GPS: {isHaziraVerified ? 'OK' : 'Checking'}</div>
                     <div className="flex items-center gap-1">WiFi: {simulatedSSID === shopSettings.wifiSSID ? 'OK' : 'Scanning'}</div>
                  </div>
               </div>
            )}

            {/* SCREEN: SELECT STAFF (TAP 1) - ONLY IF OWNER or NOT LOGGED IN */}
            {currentStep === 'SELECT_STAFF' && (
               <div className="space-y-4">
                   <p className="text-center text-gray-400 text-sm">1. Who are you?</p>
                   <div className="grid grid-cols-2 gap-4">
                        {staff.map(s => (
                            <button 
                            key={s.id}
                            onClick={() => handleStaffSelect(s)}
                            className="aspect-square bg-gray-800 rounded-2xl flex flex-col items-center justify-center border border-gray-700 active:bg-gray-700 active:scale-95 transition-all group"
                            >
                                <img src={s.avatarUrl} alt={s.name} className="w-20 h-20 rounded-full object-cover mb-3 border-2 border-gray-600 group-hover:border-green-500 transition-colors" />
                                <span className="text-lg font-medium">{s.name}</span>
                                <div className="flex items-center gap-1 mt-1">
                                    <div className={`w-2 h-2 rounded-full ${s.isClockedIn ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                                    <span className="text-xs text-gray-400">{s.isClockedIn ? 'In' : 'Out'}</span>
                                </div>
                            </button>
                        ))}
                   </div>
               </div>
            )}

            {/* SCREEN: SELECT SERVICE (TAP 2 - MULTI SELECT) */}
            {currentStep === 'SELECT_SERVICE' && (
              <div className="flex flex-col h-full">
                 <div className="flex items-center gap-3 pb-4 border-b border-gray-800 shrink-0">
                    <img src={selectedStaff?.avatarUrl} className="w-12 h-12 rounded-full border border-gray-600" />
                    <div>
                       <p className="text-sm text-gray-400">{selectedStaff?.role}</p>
                       <p className="font-bold text-lg">{selectedStaff?.name}</p>
                    </div>
                    <button onClick={handleCancel} className="ml-auto text-sm text-red-400 bg-gray-800 px-3 py-1 rounded hover:bg-gray-700">Cancel</button>
                 </div>
                 
                 <p className="text-center text-gray-400 text-sm my-4 shrink-0">2. Select Services</p>
                 
                 <div className="flex-1 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-4">
                        {services.map(srv => {
                            const isSelected = selectedServices.some(s => s.id === srv.id);
                            return (
                                <button
                                    key={srv.id}
                                    onClick={() => toggleServiceSelect(srv)}
                                    className={`p-6 rounded-2xl flex flex-col items-center justify-center gap-3 border transition-all ${
                                        isSelected 
                                        ? 'bg-green-900 border-green-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.3)]' 
                                        : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                                    }`}
                                >
                                    <span className="text-4xl">{srv.icon}</span>
                                    <span className="text-xl font-bold">{srv.name}</span>
                                    <span className={isSelected ? 'text-white font-mono' : 'text-green-400 font-mono'}>{currency}{srv.price}</span>
                                    {isSelected && <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1"><svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg></div>}
                                </button>
                            );
                        })}
                    </div>
                 </div>

                 {/* Action Bar */}
                 <div className="mt-4 pt-4 border-t border-gray-800 shrink-0">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-gray-400">Selected: {selectedServices.length}</span>
                        <span className="text-xl font-bold text-green-400">
                            {currency}{selectedServices.reduce((acc, s) => acc + s.price, 0)}
                        </span>
                    </div>
                    <button 
                        onClick={proceedToPayment}
                        disabled={selectedServices.length === 0}
                        className={`w-full font-bold py-4 rounded-xl text-lg transition-all ${
                            selectedServices.length > 0
                            ? 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-900/50'
                            : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        Review & Pay
                    </button>
                 </div>
              </div>
            )}

            {/* SCREEN: PAYMENT DETAILS */}
            {currentStep === 'PAYMENT_DETAILS' && (
                <div className="space-y-6">
                    <div className="text-center pb-4 border-b border-gray-800">
                        <p className="text-gray-400 text-sm">Reviewing Service</p>
                        <h2 className="text-2xl font-bold mt-1">Order Summary</h2>
                        <div className="text-xs text-gray-400 mt-2 space-y-1">
                            {selectedServices.map(s => (
                                <div key={s.id} className="flex justify-between px-8">
                                    <span>{s.name}</span>
                                    <span>{currency}{s.price}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gray-800 p-4 rounded-xl space-y-4">
                        <div>
                            <label className="block text-xs text-gray-400 mb-1 uppercase">Total Payable ({currency})</label>
                            <input 
                                type="number" 
                                value={customPrice}
                                onChange={(e) => setCustomPrice(parseFloat(e.target.value))}
                                className="w-full bg-black border border-gray-600 rounded-lg p-3 text-2xl font-bold text-center text-green-400 focus:outline-none focus:border-green-500"
                            />
                        </div>

                        <div>
                             <label className="block text-xs text-gray-400 mb-2 uppercase">Payment Method</label>
                             <div className="grid grid-cols-3 gap-2">
                                {(['CASH', 'BKASH', 'NAGAD'] as const).map(method => (
                                    <button
                                        key={method}
                                        onClick={() => setPaymentMethod(method)}
                                        className={`p-3 rounded-lg text-sm font-bold border transition-all ${
                                            paymentMethod === method 
                                            ? 'bg-green-900 border-green-500 text-white' 
                                            : 'bg-black border-gray-700 text-gray-400'
                                        }`}
                                    >
                                        {method}
                                    </button>
                                ))}
                             </div>
                        </div>
                    </div>

                    <button 
                        onClick={handleFinalConfirm}
                        className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl text-lg shadow-lg shadow-green-900/50 transition-all"
                    >
                        Confirm Transaction
                    </button>
                    <button onClick={() => setCurrentStep('SELECT_SERVICE')} className="w-full text-gray-500 text-sm py-2">Back to Services</button>
                </div>
            )}

            {/* SCREEN: CONFIRMATION */}
            {currentStep === 'CONFIRMATION' && (
               <div className="text-center space-y-6">
                  <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(34,197,94,0.5)]">
                     <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                     </svg>
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-green-400">Sent!</h2>
                    <p className="text-gray-400 mt-2">Owner verification pending.</p>
                  </div>
               </div>
            )}

        </div>
      </div>
    </div>
  );
};

export default StaffTerminalSimulator;
