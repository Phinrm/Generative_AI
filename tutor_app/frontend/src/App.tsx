// src/App.tsx
import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";

import AppShell from "./layout/AppShell";
import DashboardPage from "./pages/DashboardPage";
import SchedulePage from "./pages/SchedulePage";
import SubjectsPage from "./pages/SubjectsPage";
import AIPage from "./pages/AIPage";
import QuizzesPage from "./pages/QuizzesPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ProfilePage from "./pages/ProfilePage";
import VirtualClassroomPage from "./pages/VirtualClassroomPage";
import { Role } from "./types";
import { theme } from "./theme";

const App: React.FC = () => {
  const [role, setRole] = useState<Role>("Student");

  return (
    <ThemeProvider theme={theme}>
      <Router>
        <AppShell role={role} setRole={setRole}>
          <Routes>
            <Route path="/" element={<DashboardPage role={role} />} />
            <Route
              path="/classroom"
              element={<VirtualClassroomPage role={role} />}
            />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/ai" element={<AIPage />} />
            <Route path="/quizzes" element={<QuizzesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/profile" element={<ProfilePage role={role} />} />
          </Routes>
        </AppShell>
      </Router>
    </ThemeProvider>
  );
};

export default App;
