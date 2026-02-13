import React, { useState } from 'react';
import { useStore } from '../services/mockStore';
import { CURRENCY_SYMBOL } from '../constants';
import { SparklesIcon } from '../components/icons';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';

const Analytics: React.FC = () => {
  const { staff, transactions, services } = useStore();
  const [forecastEnabled, setForecastEnabled] = useState(false);

  // --- MOCK DATA GENERATION FOR CHARTS ---
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // 1. Weekly Revenue Trend (Historical + Forecast)
  const revenueData = days.map((day, index) => {
    // Random fluctuation based on "real" patterns (Weekends higher)
    const base = index > 4 ? 4000 : 2500; 
    const random = Math.floor(Math.random() * 1000);
    return {
      name: day,
      revenue: base + random,
      forecast: 0
    };
  });

  // Add Forecast Data if enabled
  if (forecastEnabled) {
    revenueData.push(
        { name: 'Mon (Next)', revenue: 0, forecast: 2600 },
        { name: 'Tue (Next)', revenue: 0, forecast: 2550 },
        { name: 'Wed (Next)', revenue: 0, forecast: 2700 }
    );
  }

  // 2. Service Popularity
  const serviceStats = services.map(s => {
    const count = transactions.filter(t => t.serviceId === s.id).length + Math.floor(Math.random() * 20) + 5; // Add mock base
    return { name: s.name, value: count };
  });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  // AI Insights Logic
  const generateInsights = () => {
    const insights = [];
    const busiestDay = revenueData.reduce((prev, current) => (prev.revenue > current.revenue) ? prev : current).name;
    
    insights.push(`Peak Traffic detected on ${busiestDay}. Recommendation: Ensure minimal staff leaves on ${busiestDay}s.`);
    
    const lowPerfService = serviceStats.reduce((prev, current) => (prev.value < current.value) ? prev : current);
    insights.push(`Low traction on "${lowPerfService.name}". Suggestion: Bundle with Haircut for a 15% discount promo.`);

    const totalRev = revenueData.reduce((acc, curr) => acc + curr.revenue, 0);
    if (totalRev < 20000) insights.push("Weekly revenue below target. Launch SMS campaign to inactive customers.");

    return insights;
  };

  const aiInsights = generateInsights();

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div>
           <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
             AI Analytics Engine
             <SparklesIcon className="w-6 h-6 text-purple-600 animate-pulse" />
           </h2>
           <p className="text-slate-500 mt-1">Deep learning insights for business optimization.</p>
        </div>
        <div className="flex items-center gap-2">
            <label className="flex items-center cursor-pointer gap-2 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow hover:shadow-md transition-shadow">
                <span className="text-sm font-medium text-slate-700">Enable AI Forecast</span>
                <input 
                    type="checkbox" 
                    className="toggle checkbox-accent w-5 h-5"
                    checked={forecastEnabled}
                    onChange={(e) => setForecastEnabled(e.target.checked)}
                />
            </label>
        </div>
      </header>

      {/* AI Insights Card */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl p-6 relative overflow-hidden shadow">
         <div className="absolute top-0 right-0 p-4 opacity-10">
            <SparklesIcon className="w-32 h-32 text-purple-600" />
         </div>
         <h3 className="text-lg font-bold text-purple-900 mb-4 flex items-center gap-2">
            <span className="bg-purple-600 text-white text-xs px-2 py-0.5 rounded shadow-sm">AUTO-GENERATED</span>
            Operational Recommendations
         </h3>
         <div className="space-y-3 relative z-10">
            {aiInsights.map((insight, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-white/70 p-3 rounded-lg backdrop-blur-sm border border-purple-100 shadow-sm">
                    <div className="w-6 h-6 rounded-full bg-purple-200 flex items-center justify-center shrink-0 text-purple-700 text-xs font-bold">
                        {idx + 1}
                    </div>
                    <p className="text-purple-800 text-sm font-medium">{insight}</p>
                </div>
            ))}
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Revenue Chart */}
          <div className="bg-white p-6 rounded-xl shadow border border-slate-200 h-[400px]">
             <h3 className="font-bold text-slate-800 mb-6">Revenue Trend & Forecast</h3>
             <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={revenueData}>
                    <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorCast" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" name="Actual Revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" strokeWidth={3} />
                    {forecastEnabled && (
                        <Area type="monotone" dataKey="forecast" name="AI Prediction" stroke="#8b5cf6" strokeDasharray="5 5" fillOpacity={1} fill="url(#colorCast)" strokeWidth={2} />
                    )}
                </AreaChart>
             </ResponsiveContainer>
          </div>

          {/* Service Distribution */}
          <div className="bg-white p-6 rounded-xl shadow border border-slate-200 h-[400px]">
             <h3 className="font-bold text-slate-800 mb-6">Service Popularity Breakdown</h3>
             <ResponsiveContainer width="100%" height="90%">
                <PieChart>
                    <Pie
                        data={serviceStats}
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={120}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {serviceStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
             </ResponsiveContainer>
          </div>
      </div>
    </div>
  );
};

export default Analytics;
