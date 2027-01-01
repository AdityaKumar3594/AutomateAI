import { lazy, Suspense, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { getCurrentUser } from "../features/auth.js";
import { setUserData } from "./redux/userSlice.js";

const Agents = lazy(() => import("./pages/Agents.jsx"));
const CreateAgent = lazy(() => import("./pages/CreateAgent.jsx"));
const Home = lazy(() => import("./pages/Home.jsx"));
const Integrations = lazy(() => import("./pages/Integrations.jsx"));
const Landing = lazy(() => import("./pages/Landing.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Schedules = lazy(() => import("./pages/Schedules.jsx"));

const PageLoader = () => (
  <main className="flex min-h-screen w-full items-center justify-center bg-zinc-950 text-sm text-zinc-400">
    Loading...
  </main>
);

const getSafeNextPath = (search) => {
  const raw = new URLSearchParams(search).get("next");
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("://")) {
    return "/app";
  }
  return raw;
};

const ProtectedRoute = ({ userData, isCheckingAuth }) => {
  const location = useLocation();

  if (isCheckingAuth) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-zinc-950 text-sm text-zinc-400">
        Restoring session...
      </main>
    );
  }

  if (!userData) {
    const nextPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${nextPath}`} replace />;
  }

  return <Outlet />;
};

const LoginRoute = ({ userData }) => {
  const location = useLocation();
  if (userData) {
    return <Navigate to={getSafeNextPath(location.search)} replace />;
  }
  return <Login />;
};

const App = () => {
  const dispatch = useDispatch();
  const userData = useSelector((state) => state.user.userData);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((user) => {
        if (active) {
          dispatch(setUserData(user));
        }
      })
      .catch((error) => {
        if (
          !active ||
          error.response?.status === 401 ||
          error.response?.status === 404
        ) {
          return;
        }
        console.error("Failed to restore the current user session:", error);
      })
      .finally(() => {
        if (active) {
          setIsCheckingAuth(false);
        }
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public landing renders immediately without blocking on /api/auth/me */}
          <Route path="/" element={<Landing />} />

          <Route path="/login" element={<LoginRoute userData={userData} />} />

          <Route
            element={
              <ProtectedRoute
                userData={userData}
                isCheckingAuth={isCheckingAuth}
              />
            }
          >
            <Route path="/app" element={<Home />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/create-agent" element={<CreateAgent />} />
            <Route path="/edit-agent/:id" element={<CreateAgent />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/schedules" element={<Schedules />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
