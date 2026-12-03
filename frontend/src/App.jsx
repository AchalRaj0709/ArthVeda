import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Fragment, useContext } from 'react';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import BackgroundEffect from './components/BackgroundEffect';

// Protected Route Wrapper — redirects to onboarding if profile is incomplete
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.isProfileComplete) return <Navigate to="/onboarding" replace />;
  return <Fragment key={user._id}>{children}</Fragment>;
};

// Onboarding Route — only accessible if logged in AND profile is incomplete
const OnboardingRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.isProfileComplete) return <Navigate to="/dashboard" replace />;
  return children;
};

const HomeRedirect = () => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  return <Navigate to={!user ? '/login' : user.isProfileComplete ? '/dashboard' : '/onboarding'} replace />;
};

function App() {
  return (
    <Router>
      <div style={{ position: 'relative', minHeight: '100vh' }}>
        <BackgroundEffect />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/onboarding"
              element={
                <OnboardingRoute>
                  <Onboarding />
                </OnboardingRoute>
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
            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
