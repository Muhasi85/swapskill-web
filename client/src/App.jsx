import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Skills from "./pages/Skills";
import MyLearning from "./pages/MyLearning";
import SkillDetails from "./pages/SkillDetails";
import LessonViewer from "./pages/LessonViewer";
import Favorites from "./pages/Favorites";
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import Contact from "./pages/Contact";
import AddSkill from "./pages/AddSkill";
import EditSkill from "./pages/EditSkill";
import MentorDashboard from "./pages/MentorDashboard";
import ManageSkills from "./pages/ManageSkills";
import AddLesson from "./pages/AddLesson";
import Leaderboard from "./pages/Leaderboard";
import UsersCrud from "./pages/UsersCrud";
import MySkills from "./pages/MySkills";
import Matches from "./pages/Matches";
import SwapRequests from "./pages/SwapRequests";
import ActiveSwaps from "./pages/ActiveSwaps";
import Wallet from "./pages/Wallet";
import SwapChat from "./pages/SwapChat";
import Certificate from "./pages/Certificate";
import SessionRoom from "./pages/SessionRoom";


function ProtectedRoute({ children }) {
  const token = localStorage.getItem("accessToken");
  return token ? children : <Navigate to="/login" replace />;
}

function MentorRoute({ children }) {
  const token = localStorage.getItem("accessToken");
  const role = localStorage.getItem("userRole");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (role !== "mentor") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/skills"
        element={
          <ProtectedRoute>
            <Skills />
          </ProtectedRoute>
        }
      />

      <Route
        path="/skills/:id"
        element={
          <ProtectedRoute>
            <SkillDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/lessons/:skillId"
        element={
          <ProtectedRoute>
            <LessonViewer />
          </ProtectedRoute>
        }
      />

      <Route
        path="/certificate/:skillId"
        element={
          <ProtectedRoute>
            <Certificate />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-learning"
        element={
          <ProtectedRoute>
            <MyLearning />
          </ProtectedRoute>
        }
      />

      <Route
        path="/favorites"
        element={
          <ProtectedRoute>
            <Favorites />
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
        path="/my-skills"
        element={
          <ProtectedRoute>
            <MySkills />
          </ProtectedRoute>
        }
      />

      <Route
        path="/matches"
        element={
          <ProtectedRoute>
            <Matches />
          </ProtectedRoute>
        }
      />

      <Route
        path="/swap-requests"
        element={
          <ProtectedRoute>
            <SwapRequests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/active-swaps"
        element={
          <ProtectedRoute>
            <ActiveSwaps />
          </ProtectedRoute>
        }
      />

      <Route
        path="/wallet"
        element={
          <ProtectedRoute>
            <Wallet />
          </ProtectedRoute>
        }
      />

      <Route
        path="/swap-chat/:id"
        element={
          <ProtectedRoute>
            <SwapChat />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/contact"
        element={
          <ProtectedRoute>
            <Contact />
          </ProtectedRoute>
        }
      />

      <Route
        path="/leaderboard"
        element={
          <ProtectedRoute>
            <Leaderboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/mentor"
        element={
          <MentorRoute>
            <MentorDashboard />
          </MentorRoute>
        }
      />

      <Route
        path="/mentor/manage"
        element={
          <MentorRoute>
            <ManageSkills />
          </MentorRoute>
        }
      />

      <Route
        path="/mentor/skills/:skillId/lessons"
        element={
          <MentorRoute>
            <AddLesson />
          </MentorRoute>
        }
      />

      <Route
        path="/add-skill"
        element={
          <MentorRoute>
            <AddSkill />
          </MentorRoute>
        }
      />

      <Route
        path="/edit-skill/:id"
        element={
          <MentorRoute>
            <EditSkill />
          </MentorRoute>
        }
      />

      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <UsersCrud />
          </ProtectedRoute>
        }
      />
      <Route
  path="/session-room/:id"
  element={
    <ProtectedRoute>
      <SessionRoom />
    </ProtectedRoute>
  }
/>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}