import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';

import { HomePage } from './pages/HomePage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { CategoriesPage } from './pages/CategoriesPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { JournalDetailPage } from './pages/JournalDetailPage.jsx';
import { SecureReaderPage } from './pages/SecureReaderPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { AdminPage } from './pages/AdminPage.jsx';
import { PolicyPage } from './pages/PolicyPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Fullscreen Protected Reader (no header/footer chrome) */}
      <Route
        path="/reader/:slug"
        element={
          <ProtectedRoute>
            <SecureReaderPage />
          </ProtectedRoute>
        }
      />

      {/* Standard Editorial Layout Routes */}
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/journals" element={<LibraryPage />} />
              <Route path="/journals/:slug" element={<JournalDetailPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/categories/:slug" element={<CategoriesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/policy/:type" element={<PolicyPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}
