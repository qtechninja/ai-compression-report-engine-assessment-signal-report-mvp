import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import DashboardPage from './pages/DashboardPage';
import AssessmentsPage from './pages/AssessmentsPage';
import AssessmentDetailPage from './pages/AssessmentDetailPage';
import ReportsPage from './pages/ReportsPage';
import ReportPage from './pages/ReportPage';
import CompressionMapPage from './pages/CompressionMapPage';
import RulesConfigPage from './pages/RulesConfigPage';

export default function App() {
  return (
    <ToastProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/assessments" element={<AssessmentsPage />} />
          <Route path="/assessments/:id" element={<AssessmentDetailPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/reports/assessment/:assessmentId" element={<ReportPage />} />
          <Route path="/reports/:id" element={<ReportPage />} />
          <Route path="/map" element={<CompressionMapPage />} />
          <Route path="/map/:id" element={<CompressionMapPage />} />
          <Route path="/rules" element={<RulesConfigPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </ToastProvider>
  );
}
