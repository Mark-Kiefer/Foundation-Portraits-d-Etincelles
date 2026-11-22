import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./components/LoginPage";
import Dashboard from "./components/Dashboard/Dashboard";
import Admin from "./components/Admin/Admin";
import Navbar from "./components/NavBar";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public route */}
          <Route path="/" element={<LoginPage />} />

          {/* Volunteer dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["volunteer", "admin"]}>
                <Navbar />
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Administrator dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <Navbar />
                <Admin />
              </ProtectedRoute>
            }
          />
        </Routes>

        <ToastContainer />
      </AuthProvider>
    </Router>
  );
}

export default App;
