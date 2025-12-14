import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import LandingPage from './pages/LandingPage';
import RoomSelection from './pages/RoomSelection';
import Room from './pages/Room';
import RoleSelection from './pages/RoleSelection';
import TeamSelection from './pages/TeamSelection';
import AdminDashboard from './pages/AdminDashboard';
import TeamDashboard from './pages/TeamDashboard';
import SpectatorView from './pages/SpectatorView';
import RetentionPhase from './pages/RetentionPhase';
import AuctionPhase from './pages/AuctionPhase';
import ResultsView from './pages/ResultsView';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/rooms" element={<RoomSelection />} />
          <Route path="/room/:code" element={<Room />} />
          <Route path="/room/:code/role" element={<RoleSelection />} />
          <Route path="/room/:code/team-select" element={<TeamSelection />} />
          <Route path="/room/:code/admin" element={<AdminDashboard />} />
          <Route path="/room/:code/team/:teamId" element={<TeamDashboard />} />
          <Route path="/room/:code/spectator" element={<SpectatorView />} />
          <Route path="/room/:code/retention" element={<RetentionPhase />} />
          <Route path="/room/:code/auction" element={<AuctionPhase />} />
          <Route path="/room/:code/results" element={<ResultsView />} />
        </Routes>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;

