import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';

const TeamDashboard = () => {
  const { code, teamId } = useParams();
  const navigate = useNavigate();
  const { api } = useAuth();
  const { socket } = useSocket();
  const [team, setTeam] = useState(null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    if (socket) {
      socket.on('auction-started', (data) => {
        if (data.hasRetentions) {
          navigate(`/room/${code}/retention`);
        } else {
          navigate(`/room/${code}/auction`);
        }
      });
      socket.on('retention-started', () => {
        navigate(`/room/${code}/retention`);
      });
      socket.on('auction-phase-started', () => {
        navigate(`/room/${code}/auction`);
      });
    }
    return () => {
      if (socket) {
        socket.off('auction-started');
        socket.off('retention-started');
        socket.off('auction-phase-started');
      }
    };
  }, [socket, code, teamId]);

  const fetchData = async () => {
    try {
      const [teamRes, roomRes] = await Promise.all([
        api.get(`/teams/${teamId}`),
        api.get(`/rooms/${code}`)
      ]);
      setTeam(teamRes.data.team);
      setRoom(roomRes.data.room);
    } catch (error) {
      toast.error('Failed to fetch team data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!team) {
    return <div className="min-h-screen flex items-center justify-center">Team not found</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto"
      >
        {/* Team Welcome Animation */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.8, type: "spring" }}
          className="card text-center mb-8"
        >
          {team.logo && (
            <motion.img
              src={team.logo}
              alt={team.name}
              className="w-32 h-32 mx-auto mb-4 rounded-full"
              whileHover={{ scale: 1.1, rotate: 360 }}
              transition={{ duration: 0.5 }}
            />
          )}
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-5xl font-bold mb-4"
            style={{ color: team.color || '#3b82f6' }}
          >
            {team.name}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-xl text-gray-400"
          >
            Welcome to the Auction!
          </motion.p>
        </motion.div>

        {/* Waiting Screen */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="card text-center"
        >
          <Loader2 className="w-16 h-16 mx-auto mb-4 animate-spin text-blue-400" />
          <h2 className="text-2xl font-bold mb-2">Waiting for Admin</h2>
          <p className="text-gray-400">
            The admin is configuring the auction settings. Please wait...
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default TeamDashboard;

