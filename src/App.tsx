import { type ReactNode, useEffect } from "react";
import {
  Navigate,
  Outlet,
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import MainLayout from "./components/MainLayout";
import { useAuth } from "./hooks/useAuth";
import { getPendingShare, isRunningStandalone } from "./lib/shareTarget";
import CollectionDetailPage from "./pages/CollectionDetailPage";
import CollectionsPage from "./pages/CollectionsPage";
import HomePage from "./pages/HomePage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import OnboardingPage from "./pages/OnboardingPage";
import PrivacyPage from "./pages/PrivacyPage";
import ProfilePage from "./pages/ProfilePage";
import SavePage from "./pages/SavePage";
import SignupPage from "./pages/SignupPage";
import TermsPage from "./pages/TermsPage";
import VideoDetailPage from "./pages/VideoDetailPage";

const ProtectedRoute = () => {
  const { session, isInitialized } = useAuth();

  if (!isInitialized) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return session ? <Outlet /> : <Navigate to="/login" replace />;
};

const StandaloneAuthCheck = ({ children }: { children: ReactNode }) => {
  const { session, isInitialized } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isInitialized) return;

    if (isRunningStandalone() && !session) {
      const publicPaths = ["/login", "/signup", "/privacy", "/terms"];

      if (location.pathname === "/save") {
        const searchParams = new URLSearchParams(location.search);

        const hasSharedUrl = !!(
          searchParams.get("url") ||
          searchParams.get("text") ||
          getPendingShare()?.url
        );

        if (!hasSharedUrl) {
          navigate("/login", { replace: true });
        }
      } else if (!publicPaths.includes(location.pathname)) {
        navigate("/login", { replace: true });
      }
    }
  }, [isInitialized, session, location.pathname, location.search, navigate]);

  return <>{children}</>;
};

function App() {
  return (
    <Router>
      <StandaloneAuthCheck>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Public share-target route - no auth required, no app chrome */}
          <Route path="/save" element={<SavePage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/home" element={<HomePage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/video/:id" element={<VideoDetailPage />} />
              <Route
                path="/collection/:id"
                element={<CollectionDetailPage />}
              />
            </Route>

            <Route path="/onboarding" element={<OnboardingPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </StandaloneAuthCheck>
    </Router>
  );
}

export default App;
