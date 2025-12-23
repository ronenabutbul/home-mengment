import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { remult } from 'remult';
import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { userStore } from './stores/Users/user.store';
import { i18nStore } from './stores/I18n/i18n.store';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Receipts } from './pages/Receipts';
import { Payments } from './pages/Payments';
import { OwnerPortal } from './pages/OwnerPortal';
import { OwnerProfile } from './pages/OwnerProfile';
import { CommitteeManagement } from './pages/CommitteeManagement';
import { CommitteeSetupWizard } from './pages/CommitteeSetupWizard';
import { CommitteeSettings } from './pages/CommitteeSettings';
import { Reports } from './pages/Reports';
import { ReceiptHistory } from './pages/ReceiptHistory';
import { Messages } from './pages/Messages';
import { CreateInquiry } from './pages/CreateInquiry';
import { MyInquiries } from './pages/MyInquiries';
import { OwnerInquiries } from './pages/OwnerInquiries';
import { CreateBroadcastMessage } from './pages/CreateBroadcastMessage';
import { BroadcastMessages } from './pages/BroadcastMessages';
import { MyBroadcastMessages } from './pages/MyBroadcastMessages';
import { CreateCommitteeInquiry } from './pages/CreateCommitteeInquiry';
import { CommitteeInquiries } from './pages/CommitteeInquiries';
import { MyCommitteeInquiries } from './pages/MyCommitteeInquiries';
import { CommitteeSurveys } from './pages/CommitteeSurveys';
import { CreateSurvey } from './pages/CreateSurvey';
import { SurveyResults } from './pages/SurveyResults';
import { MySurveys } from './pages/MySurveys';
import { SurveyResponse } from './pages/SurveyResponse';
import { SurveyResultsView } from './pages/SurveyResultsView';
import { SurveyResponsesTable } from './pages/SurveyResponsesTable';

// Configure Remult
remult.apiClient.url = '/api';

// Set auth token if exists
const token = localStorage.getItem('token');
if (token) {
  remult.apiClient.httpClient = (url, options) => {
    options = options || {};
    options.headers = options.headers || {};
    (options.headers as any)['Authorization'] = `Bearer ${token}`;
    return fetch(url, options);
  };
}

const ProtectedRoute = observer(({ children }: { children: React.ReactNode }) => {
  const [isChecking, setIsChecking] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const checkAuth = async () => {
      // If no token, redirect immediately
      if (!token) {
        setIsChecking(false);
        return;
      }

      // If token exists but no user, try to fetch user
      if (token && !userStore.currentUser) {
        try {
          await userStore.fetchCurrentUser();
        } catch (error) {
          // If fetch fails (e.g., token is invalid), clear token and redirect
          console.error('Failed to fetch user:', error);
          localStorage.removeItem('token');
        } finally {
          setIsChecking(false);
        }
      } else {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [token]);

  // Show loading state while checking
  if (isChecking) {
    return null; // Or a loading spinner
  }

  // If no token or no user after check, redirect to login
  if (!token || !userStore.currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
});

const CommitteeMemberRoute = observer(({ children }: { children: React.ReactNode }) => {
  const [isChecking, setIsChecking] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const checkAuth = async () => {
      // If no token, redirect immediately
      if (!token) {
        setIsChecking(false);
        return;
      }

      // If token exists but no user, try to fetch user
      if (token && !userStore.currentUser) {
        try {
          await userStore.fetchCurrentUser();
        } catch (error) {
          // If fetch fails (e.g., token is invalid), clear token and redirect
          console.error('Failed to fetch user:', error);
          localStorage.removeItem('token');
        } finally {
          setIsChecking(false);
        }
      } else {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [token]);

  // Show loading state while checking
  if (isChecking) {
    return null; // Or a loading spinner
  }

  // If no token or no user after check, redirect to login
  if (!token || !userStore.currentUser) {
    return <Navigate to="/login" replace />;
  }

  const isCommitteeMember = userStore.currentUser?.role === 'CommitteeMember' || 
                           userStore.currentUser?.role === 'Treasurer' ||
                           userStore.currentUser?.role === 'SuperAdmin';
  if (!isCommitteeMember) {
    return <Navigate to="/owner-portal" replace />;
  }
  return <>{children}</>;
});

const AppContent = observer(() => {
  useEffect(() => {
    // Set initial language and direction
    const lang = i18nStore.currentLanguage;
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
  }, []);

  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receipts"
          element={
            <CommitteeMemberRoute>
              <Receipts />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <CommitteeMemberRoute>
              <Payments />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/owner-portal"
          element={
            <ProtectedRoute>
              <OwnerPortal />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/profile"
          element={
            <ProtectedRoute>
              <OwnerProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/committee"
          element={
            <ProtectedRoute>
              <CommitteeManagement />
            </ProtectedRoute>
          }
        />
            <Route
              path="/committee/setup"
              element={
                <ProtectedRoute>
                  <CommitteeSetupWizard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/committee/settings"
              element={
                <ProtectedRoute>
                  <CommitteeSettings />
                </ProtectedRoute>
              }
            />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receipt-history"
          element={
            <ProtectedRoute>
              <ReceiptHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <Messages />
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-inquiry"
          element={
            <ProtectedRoute>
              <CreateInquiry />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-inquiries"
          element={
            <ProtectedRoute>
              <MyInquiries />
            </ProtectedRoute>
          }
        />
        <Route
          path="/committee/owner-inquiries"
          element={
            <CommitteeMemberRoute>
              <OwnerInquiries />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/create-broadcast"
          element={
            <CommitteeMemberRoute>
              <CreateBroadcastMessage />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/broadcast-messages"
          element={
            <CommitteeMemberRoute>
              <BroadcastMessages />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/owner/broadcast-messages"
          element={
            <ProtectedRoute>
              <MyBroadcastMessages />
            </ProtectedRoute>
          }
        />
        <Route
          path="/committee/create-inquiry"
          element={
            <CommitteeMemberRoute>
              <CreateCommitteeInquiry />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/inquiries"
          element={
            <CommitteeMemberRoute>
              <CommitteeInquiries />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/owner/committee-inquiries"
          element={
            <ProtectedRoute>
              <MyCommitteeInquiries />
            </ProtectedRoute>
          }
        />
        <Route
          path="/committee/surveys"
          element={
            <CommitteeMemberRoute>
              <CommitteeSurveys />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/surveys/create"
          element={
            <CommitteeMemberRoute>
              <CreateSurvey />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/surveys/:id/edit"
          element={
            <CommitteeMemberRoute>
              <CreateSurvey />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/surveys/:id/results"
          element={
            <CommitteeMemberRoute>
              <SurveyResults />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/committee/surveys/:id/responses-table"
          element={
            <CommitteeMemberRoute>
              <SurveyResponsesTable />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/my-surveys"
          element={
            <ProtectedRoute>
              <MySurveys />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-surveys/:id"
          element={
            <ProtectedRoute>
              <SurveyResponse />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-surveys/:id/results"
          element={
            <ProtectedRoute>
              <SurveyResultsView />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
});

function App() {
  return <AppContent />;
}

export default App;
