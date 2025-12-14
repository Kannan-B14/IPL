import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Shield, Users, Eye, Crown } from 'lucide-react';

const RoleSelection = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  const { socket, joinRoom } = useSocket();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRoom();
    if (socket) {
      joinRoom(code);
    }
  }, [code, socket]);

  const fetchRoom = async () => {
    try {
      const response = await api.get(`/rooms/${code}`);
      setRoom(response.data.room);
    } catch (error) {
      toast.error('Failed to fetch room');
      navigate('/rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleSelect = async (role) => {
    try {
      if (role === 'admin') {
        if (room.adminId !== user.id) {
          toast.error('Only the room creator can be admin');
          return;
        }
        navigate(`/room/${code}/admin`);
      } else if (role === 'team') {
        // Show team selection or create team
        navigate(`/room/${code}/team-select`);
      } else if (role === 'spectator') {
        navigate(`/room/${code}/spectator`);
      }
    } catch (error) {
      toast.error('Failed to select role');
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const isAdmin = room.adminId === user.id;

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-4xl w-full"
      >
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-5xl font-bold text-center mb-4"
        >
          Select Your Role
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-center text-gray-400 mb-12 text-xl"
        >
          Room: {room.name} ({room.code})
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleRoleSelect('admin')}
              className="card text-center cursor-pointer group"
            >
              <motion.div
                className="mb-6 flex justify-center"
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                <Crown className="w-16 h-16 text-yellow-400" />
              </motion.div>
              <h3 className="text-2xl font-bold mb-4">Admin</h3>
              <p className="text-gray-400 mb-6">
                Control the auction, set players, manage timer, and oversee the entire process
              </p>
              <div className="btn-primary w-full">Select Admin</div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: isAdmin ? 0.4 : 0.3 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleRoleSelect('team')}
            className="card text-center cursor-pointer group"
          >
            <motion.div
              className="mb-6 flex justify-center"
              whileHover={{ scale: 1.1 }}
            >
              <Users className="w-16 h-16 text-blue-400" />
            </motion.div>
            <h3 className="text-2xl font-bold mb-4">Team</h3>
            <p className="text-gray-400 mb-6">
              Join as a team, bid on players, use retentions and RTMs
            </p>
            <div className="btn-primary w-full">Select Team</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: isAdmin ? 0.5 : 0.4 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleRoleSelect('spectator')}
            className="card text-center cursor-pointer group"
          >
            <motion.div
              className="mb-6 flex justify-center"
              whileHover={{ scale: 1.1 }}
            >
              <Eye className="w-16 h-16 text-purple-400" />
            </motion.div>
            <h3 className="text-2xl font-bold mb-4">Spectator</h3>
            <p className="text-gray-400 mb-6">
              Watch the auction live without participating
            </p>
            <div className="btn-primary w-full">Select Spectator</div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default RoleSelection;

