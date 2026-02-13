
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import OwnerDashboard from './pages/OwnerDashboard';
import StaffTerminalSimulator from './pages/StaffTerminalSimulator';
import InventoryAnalysis from './pages/InventoryAnalysis';
import StaffAnalytics from './pages/StaffAnalytics';
import AdminManagement from './pages/AdminManagement';
import TeamManagement from './pages/TeamManagement';
import Analytics from './pages/Analytics';
import TransactionLogs from './pages/TransactionLogs';
import Settings from './pages/Settings';
import LoginPage from './pages/LoginPage';
import { useStore } from './services/mockStore';

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { auth } = useStore();
  
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        <Route path="/*" element={
          <ProtectedRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<OwnerDashboard />} />
                <Route path="/transactions" element={<TransactionLogs />} />
                <Route path="/staff" element={<StaffAnalytics />} />
                <Route path="/team" element={<TeamManagement />} />
                <Route path="/inventory" element={<InventoryAnalysis />} />
                <Route path="/services" element={<AdminManagement />} /> 
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/settings" element={<Settings />} />
                
                {/* The Simulator Route - mimics the mobile app */}
                <Route path="/simulator" element={<StaffTerminalSimulator />} />
                
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </HashRouter>
  );
};

export default App;
