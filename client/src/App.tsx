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
import { CustomersPage } from './pages/Customers';
import { ProductsServicesPage } from './pages/ProductsServices';
import { VATReturnPage } from './pages/VATReturns';
import { BusinessTypeSelection } from './pages/BusinessTypeSelection';
import { BusinessSetupWizard } from './pages/BusinessSetupWizard';
import { AccountHome } from './pages/AccountHome';
import { BusinessDashboard } from './pages/BusinessDashboard';
import { CommitteeDashboard } from './pages/CommitteeDashboard';
import { InvoicesPage } from './pages/business/InvoicesPage';
import { InvoiceReceiptsPage } from './pages/business/InvoiceReceiptsPage';
import { BusinessReceiptsPage } from './pages/business/BusinessReceiptsPage';
import { AllocationNumbersPage } from './pages/business/AllocationNumbersPage';
import { DocumentSeriesPage } from './pages/business/DocumentSeriesPage';
import { BusinessReportsPage } from './pages/business/BusinessReportsPage';
import { CreateDocumentPage } from './pages/CreateDocumentPage';
import { DocumentViewPage } from './pages/DocumentViewPage';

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
  const [authError, setAuthError] = useState<number | null>(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const checkAuth = async () => {
      // If no token, redirect immediately
      if (!token) {
        setIsChecking(false);
        setAuthError(401);
        return;
      }

      // If token exists but no user, try to fetch user
      if (token && !userStore.currentUser) {
        try {
          await userStore.fetchCurrentUser();
          setAuthError(null);
        } catch (error: any) {
          // If fetch fails, check the error type
          console.error('Failed to fetch user:', error);
          const status = error.response?.status;
          setAuthError(status || 500);
          
          // Only clear token on 401 (unauthorized)
          // For 500 errors, keep token - might be temporary server issue
          if (status === 401) {
            localStorage.removeItem('token');
            userStore.currentUser = null;
          }
        } finally {
          setIsChecking(false);
        }
      } else {
        setIsChecking(false);
        setAuthError(null);
      }
    };

    checkAuth();
  }, [token]);

  // Show loading state while checking
  if (isChecking) {
    return null; // Or a loading spinner
  }

  // If no token, redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If we have a token but got 401 error, redirect to login
  if (authError === 401) {
    return <Navigate to="/login" replace />;
  }

  // If we have a token and user, allow access
  // If we have a token but no user due to 500 error, also allow access
  // (user might have valid session, just server issue)
  if (userStore.currentUser) {
    return <>{children}</>;
  }

  // If token exists but no user and it's not a 401, allow access
  // (might be temporary server issue)
  if (token && authError !== 401) {
    return <>{children}</>;
  }

  // Fallback: redirect to login
  return <Navigate to="/login" replace />;
});

const CommitteeMemberRoute = observer(({ children }: { children: React.ReactNode }) => {
  const [isChecking, setIsChecking] = useState(true);
  const [authError, setAuthError] = useState<number | null>(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const checkAuth = async () => {
      // If no token, redirect immediately
      if (!token) {
        setIsChecking(false);
        setAuthError(401);
        return;
      }

      // If token exists but no user, try to fetch user
      if (token && !userStore.currentUser) {
        try {
          await userStore.fetchCurrentUser();
          setAuthError(null);
        } catch (error: any) {
          // If fetch fails, check the error type
          console.error('Failed to fetch user:', error);
          const status = error.response?.status;
          setAuthError(status || 500);
          
          // Only clear token on 401 (unauthorized)
          // For 500 errors, keep token - might be temporary server issue
          if (status === 401) {
            localStorage.removeItem('token');
            userStore.currentUser = null;
          }
        } finally {
          setIsChecking(false);
        }
      } else {
        setIsChecking(false);
        setAuthError(null);
      }
    };

    checkAuth();
  }, [token]);

  // Show loading state while checking
  if (isChecking) {
    return null; // Or a loading spinner
  }

  // If no token, redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If we have a token but got 401 error, redirect to login
  if (authError === 401) {
    return <Navigate to="/login" replace />;
  }

  // If we have a token and user, check role
  // If we have a token but no user due to 500 error, also allow access
  // (user might have valid session, just server issue)
  if (userStore.currentUser) {
    const isCommitteeMember = userStore.currentUser.role === 'CommitteeMember' || 
                             userStore.currentUser.role === 'Treasurer' ||
                             userStore.currentUser.role === 'SuperAdmin';
    if (!isCommitteeMember) {
      return <Navigate to="/owner-portal" replace />;
    }
    return <>{children}</>;
  }

  // If token exists but no user and it's not a 401, allow access
  // (might be temporary server issue)
  if (token && authError !== 401) {
    return <>{children}</>;
  }

  // Fallback: redirect to login
  return <Navigate to="/login" replace />;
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
        <Route path="/select-business-type" element={<BusinessTypeSelection />} />
        <Route
          path="/business-setup"
          element={
            <ProtectedRoute>
              <BusinessSetupWizard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <AccountHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account-home"
          element={
            <ProtectedRoute>
              <AccountHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business-dashboard"
          element={
            <ProtectedRoute>
              <BusinessDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/committee-dashboard"
          element={
            <ProtectedRoute>
              <CommitteeDashboard />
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
              path="/committee-setup"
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
        <Route
          path="/customers"
          element={
            <CommitteeMemberRoute>
              <CustomersPage />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/products-services"
          element={
            <CommitteeMemberRoute>
              <ProductsServicesPage />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/vat-returns"
          element={
            <CommitteeMemberRoute>
              <VATReturnPage />
            </CommitteeMemberRoute>
          }
        />
        <Route
          path="/business/invoices"
          element={
            <ProtectedRoute>
              <InvoicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/invoice-receipts"
          element={
            <ProtectedRoute>
              <InvoiceReceiptsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/receipts"
          element={
            <ProtectedRoute>
              <BusinessReceiptsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/allocation-numbers"
          element={
            <ProtectedRoute>
              <AllocationNumbersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/document-series"
          element={
            <ProtectedRoute>
              <DocumentSeriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/reports"
          element={
            <ProtectedRoute>
              <BusinessReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/documents/create"
          element={
            <ProtectedRoute>
              <CreateDocumentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business/documents/:documentType/:id"
          element={
            <ProtectedRoute>
              <DocumentViewPage />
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
