import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Plus, Lock, Unlock, Users, ArrowRight } from 'lucide-react';

const RoomSelection = () => {
  const navigate = useNavigate();
  const { api } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [createData, setCreateData] = useState({ name: '', isPublic: true, password: '', maxTeams: 10 });
  const [joinData, setJoinData] = useState({ code: '', password: '' });

  useEffect(() => {
    fetchRooms();
    const interval = setInterval(fetchRooms, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await api.get('/rooms/public');
      setRooms(response.data.rooms);
    } catch (error) {
      console.error('Fetch rooms error:', error);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/rooms/create', createData);
      toast.success('Room created!');
      navigate(`/room/${response.data.room.code}/role`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create room');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/rooms/${joinData.code}/join`, { password: joinData.password });
      toast.success('Joined room!');
      navigate(`/room/${joinData.code}/role`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join room');
    }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-8"
        >
          <h1 className="text-4xl font-bold">Rooms</h1>
          <div className="flex gap-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowJoinModal(true)}
              className="btn-secondary"
            >
              Join Room
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Room
            </motion.button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room, index) => (
            <motion.div
              key={room.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="card cursor-pointer"
              onClick={() => navigate(`/room/${room.code}/role`)}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">{room.name}</h3>
                {room.isPublic ? (
                  <Unlock className="w-5 h-5 text-green-400" />
                ) : (
                  <Lock className="w-5 h-5 text-yellow-400" />
                )}
              </div>
              <div className="text-sm text-gray-400 mb-2">Code: {room.code}</div>
              <div className="flex items-center gap-2 text-gray-300">
                <Users className="w-4 h-4" />
                <span>{room._count?.teams || 0} / {room.maxTeams} teams</span>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-gray-400">Admin: {room.admin?.username}</span>
                <ArrowRight className="w-5 h-5" />
              </div>
            </motion.div>
          ))}
        </div>

        {rooms.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            No public rooms available. Create one to get started!
          </div>
        )}
      </div>

      {/* Create Room Modal */}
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
            <h2 className="text-2xl font-bold mb-6">Create Room</h2>
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <input
                type="text"
                placeholder="Room Name"
                value={createData.name}
                onChange={(e) => setCreateData({ ...createData, name: e.target.value })}
                className="input-field"
                required
              />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={createData.isPublic}
                  onChange={(e) => setCreateData({ ...createData, isPublic: e.target.checked, password: '' })}
                  className="w-5 h-5"
                />
                <label>Public Room</label>
              </div>
              {!createData.isPublic && (
                <input
                  type="password"
                  placeholder="Password"
                  value={createData.password}
                  onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
                  className="input-field"
                  required
                />
              )}
              <input
                type="number"
                placeholder="Max Teams (default: 10)"
                value={createData.maxTeams}
                onChange={(e) => setCreateData({ ...createData, maxTeams: parseInt(e.target.value) || 10 })}
                className="input-field"
                min="2"
                max="10"
              />
              <button type="submit" className="btn-primary w-full">Create</button>
            </form>
          </motion.div>
        </motion.div>
      )}

      {/* Join Room Modal */}
      {showJoinModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowJoinModal(false)}
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="card max-w-md w-full"
          >
            <h2 className="text-2xl font-bold mb-6">Join Room</h2>
            <form onSubmit={handleJoinRoom} className="space-y-4">
              <input
                type="text"
                placeholder="Room Code"
                value={joinData.code}
                onChange={(e) => setJoinData({ ...joinData, code: e.target.value.toUpperCase() })}
                className="input-field"
                maxLength={6}
                required
              />
              <input
                type="password"
                placeholder="Password (if private)"
                value={joinData.password}
                onChange={(e) => setJoinData({ ...joinData, password: e.target.value })}
                className="input-field"
              />
              <button type="submit" className="btn-primary w-full">Join</button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default RoomSelection;

