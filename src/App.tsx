import React from "react";
import { Routes, Route } from "react-router-dom";
import { Workspace, Paths, Compare } from "./explore/Workspace";
import { Catalog, School } from "./explore/Catalog";
import { Reset } from "./explore/Reset";
const Platform = React.lazy(() => import("./pages/Platform"));
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";
import Simulateur from "./pages/Simulateur";
import AppShell from "./components/AppShell";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import FullPageLoader from "./components/FullPageLoader";

function AppContent() {
  const { authReady } = useAuth();

  if (!authReady) {
    return <FullPageLoader />;
  }

  return (
    <div className="App">
      <Routes>
        {/* Public routes */}
        <Route element={<Workspace />}>
          <Route path="/" element={<Paths />} />
          <Route path="/plan" element={<Paths plan />} />
          <Route path="/formation/:id" element={<Compare single />} />
          <Route path="/comparer" element={<Compare />} />
          <Route path="/platform" element={<Catalog />} />
          <Route path="/ecole/:id" element={<School />} />
          <Route path="/reset-password" element={<Reset />} />
          <Route
            path="/carte"
            element={
              <React.Suspense fallback="Chargement…">
                <Platform />
              </React.Suspense>
            }
          />
          <Route
            path="/simulateur"
            element={
              <>
                <label>Simulateur de notes</label>
                <h1>Mon objectif au bac</h1>
                <p>
                  Estime la note à viser au national. Historique conservé sur
                  cet appareil.
                </p>
                <Simulateur />
              </>
            }
          />
          <Route
            path="*"
            element={<a href="/">Page introuvable · Retour aux trajectoires</a>}
          />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Authenticated routes — wrapped in AppShell (sidebar + navbar) */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/profile/*" element={<Profile />} />
        </Route>
      </Routes>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
