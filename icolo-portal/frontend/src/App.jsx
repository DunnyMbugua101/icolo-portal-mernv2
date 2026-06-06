import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Ideas from "./pages/Ideas.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import Gigs from "./pages/Gigs.jsx";
import Calendar from "./pages/Calendar.jsx";
import Chat from "./pages/Chat.jsx";
import Messages from "./pages/Messages.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/ideas" element={<Ideas />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/gigs" element={<Gigs />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </Layout>
  );
}
