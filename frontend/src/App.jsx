import { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { subscribeAuthState } from "./utils/authService";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import AdminRoute from "./components/AdminRoute";

import Home from "./pages/Home";
import Scan from "./pages/Scan";
import History from "./pages/History";
import Guide from "./pages/Guide";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";

const EcoMap = lazy(() => import("./pages/EcoMap"));
const Statistics = lazy(() => import("./pages/Statistics"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));

import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((currentUser) => {
      setUser(currentUser);
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f8fafc",
          color: "#475569",
          fontSize: "0.95rem",
        }}
      >
        Đang tải EcoSort AI...
      </div>
    );
  }

  return (
    <div className="app-layout">
      <ScrollToTop />
      <Navbar user={user} />

      <div className="app-main-content">
        <Suspense
          fallback={
            <div
              style={{
                minHeight: "50vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#475569",
                fontSize: "0.95rem",
              }}
            >
              Đang tải trang...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/scan" element={<Scan user={user} />} />
            <Route path="/map" element={<EcoMap user={user} />} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/history" element={<History key={user?.uid ?? "guest"} user={user} />} />
            <Route path="/statistics" element={<Statistics user={user} />} />
            <Route path="/profile" element={<Profile user={user} />} />
            <Route
              path="/admin"
              element={
                <AdminRoute user={user}>
                  <AdminDashboard user={user} defaultTab="overview" />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/feedback"
              element={
                <AdminRoute user={user}>
                  <AdminDashboard user={user} defaultTab="feedback" />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute user={user}>
                  <AdminDashboard user={user} defaultTab="users" />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/classes"
              element={
                <AdminRoute user={user}>
                  <AdminDashboard user={user} defaultTab="classes" />
                </AdminRoute>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Suspense>
      </div>

      <Footer />
    </div>
  );
}
