import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import AuthPage from "./components/Auth/AuthPage";
import ProtectedRoute from "./components/Common/ProtectedRoute";
import Dashboard from "./components/Dashboard/Dashboard";
import Chat from "./components/Chat/Chat";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="/copilot"
          element={<Chat />}
      />
      </Routes>
      </BrowserRouter>
  );
}

export default App;