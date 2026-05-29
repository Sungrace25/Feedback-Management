import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import Dashboard from './pages/Dashboard';
import FeedbackInbox from './pages/FeedbackInbox';
import FeedbackDetail from './pages/FeedbackDetail';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import ProviderScorecard from './pages/ProviderScorecard';
import SurveyKiosk from './pages/SurveyKiosk';
import SurveyPortal from './pages/SurveyPortal';
import Settings from './pages/Settings';

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <div style={{ marginLeft: 'var(--sidebar-width)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <TopBar />
        <main style={{ flex: 1, padding: 24 }}>
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Survey pages - no layout */}
        <Route path="/survey/kiosk" element={<SurveyKiosk />} />
        <Route path="/survey/:token" element={<SurveyPortal />} />

        {/* Main app with layout */}
        <Route path="/" element={<Layout><Dashboard /></Layout>} />
        <Route path="/feedback" element={<Layout><FeedbackInbox /></Layout>} />
        <Route path="/feedback/:id" element={<Layout><FeedbackDetail /></Layout>} />
        <Route path="/analytics" element={<Layout><Analytics /></Layout>} />
        <Route path="/reports" element={<Layout><Reports /></Layout>} />
        <Route path="/reports/provider-scorecard" element={<Layout><ProviderScorecard /></Layout>} />
        <Route path="/settings" element={<Layout><Settings /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
