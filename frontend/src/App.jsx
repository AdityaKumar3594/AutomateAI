import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { getCurrentUser } from "../features/auth.js";
import Home from "./pages/Home.jsx";
import Login from "./pages/login.jsx";
import { setUserData } from "./redux/userSlice.js";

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
        if (!active || error.response?.status === 401 || error.response?.status === 404) {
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

  if (isCheckingAuth) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#121317] text-sm text-slate-300">
        Restoring session...
      </main>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={userData ? <Home /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/login"
          element={userData ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="*"
          element={<Navigate to={userData ? "/" : "/login"} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
