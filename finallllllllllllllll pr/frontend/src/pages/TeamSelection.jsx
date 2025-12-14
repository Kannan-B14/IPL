import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, Users } from 'lucide-react';

const TeamSelection = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  const { socket, joinRoom } = useSocket();
  const [teams, setTeams] = useState([]);
  const [room, setRoom] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [teamData, setTeamData] = useState({ name: '', logo: '', color: '#3b82f6' });

  useEffect(() => {
    fetchData();
    if (socket) {
      joinRoom(code);
    }
  }, [code, socket]);

  const fetchData = async () => {
    try {
      const [roomRes, teamsRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/teams/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setTeams(teamsRes.data.teams);
    } catch (error) {
      toast.error('Failed to fetch teams');
    }
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/teams/create', {
        roomId: room.id,
        ...teamData
      });
      toast.success('Team created!');
      navigate(`/room/${code}/team/${response.data.team.id}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create team');
    }
  };

  const handleJoinTeam = async (teamId) => {
    try {
      await api.post(`/teams/${teamId}/join`);
      toast.success('Joined team!');
      navigate(`/room/${code}/team/${teamId}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join team');
    }
  };

  if (!room) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Select or Create Team</h1>
          <p className="text-gray-400">Room: {room.name}</p>
        </motion.div>

        <div className="flex justify-end mb-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Team
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="card cursor-pointer"
              onClick={() => handleJoinTeam(team.id)}
            >
              {team.logo && (
                <img
                  src={team.logo}
                  alt={team.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                />
              )}
              <h3 className="text-2xl font-bold text-center mb-4">{team.name}</h3>
              <div className="flex items-center justify-center gap-2 text-gray-400">
                <Users className="w-5 h-5" />
                <span>{team.members?.length || 0} members</span>
              </div>
            </motion.div>
          ))}
        </div>

        {teams.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            No teams yet. Create one to get started!
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="card max-w-md w-full"
          >
            <h2 className="text-2xl font-bold mb-6">Create Team</h2>
            <form onSubmit={handleCreateTeam} className="space-y-4">
              <input
                type="text"
                placeholder="Team Name"
                value={teamData.name}
                onChange={(e) => setTeamData({ ...teamData, name: e.target.value })}
                className="input-field"
                required
              />
              <input
                type="url"
                placeholder="Team Logo URL (optional)"
                value={teamData.logo}
                onChange={(e) => setTeamData({ ...teamData, logo: e.target.value })}
                className="input-field"
              />
              <input
                type="color"
                value={teamData.color}
                onChange={(e) => setTeamData({ ...teamData, color: e.target.value })}
                className="input-field h-12"
              />
              <button type="submit" className="btn-primary w-full">Create Team</button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default TeamSelection;

