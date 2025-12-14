import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { CheckCircle, XCircle, Users } from 'lucide-react';

const RetentionPhase = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  const { socket } = useSocket();
  const [room, setRoom] = useState(null);
  const [auction, setAuction] = useState(null);
  const [team, setTeam] = useState(null);
  const [retentionStatus, setRetentionStatus] = useState(null);
  const [players, setPlayers] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showRetentionModal, setShowRetentionModal] = useState(false);
  const [retentionPrice, setRetentionPrice] = useState('');

  useEffect(() => {
    fetchData();
    if (socket) {
      socket.on('player-retained', (data) => {
        if (data.teamId === team?.id) {
          fetchData();
        }
      });
      socket.on('retentions-completed', () => {
        toast.success('All teams completed retentions!');
      });
      socket.on('auction-phase-started', () => {
        navigate(`/room/${code}/auction`);
      });
    }
    return () => {
      if (socket) {
        socket.off('player-retained');
        socket.off('retentions-completed');
        socket.off('auction-phase-started');
      }
    };
  }, [socket, code, team]);

  const fetchData = async () => {
    try {
      const [roomRes, auctionRes, retentionRes, playersRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/auctions/room/${code}`),
        api.get(`/auctions/room/${code}/retentions`),
        api.get(`/players/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setAuction(auctionRes.data.auction);
      setRetentionStatus(retentionRes.data);
      
      // Get user's team
      const teamsRes = await api.get(`/teams/room/${roomRes.data.room.id}`);
      const userTeam = teamsRes.data.teams.find(t => 
        t.members.some(m => m.userId === user.id)
      );
      setTeam(userTeam);
      
      setPlayers(playersRes.data.players);
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  const handleRetainPlayer = (player) => {
    if (!team) {
      toast.error('You are not part of a team');
      return;
    }
    
    const retentionCount = team.retentions?.length || 0;
    if (retentionCount >= team.maxRetentions) {
      toast.error('Retention limit reached');
      return;
    }

    setSelectedPlayer(player);
    setShowRetentionModal(true);
  };

  const confirmRetention = () => {
    if (!selectedPlayer || !team || !auction) return;

    const price = parseFloat(retentionPrice);
    if (isNaN(price) || price <= 0) {
      toast.error('Invalid price');
      return;
    }

    // Validate price rounding
    if (price % 0.25 !== 0) {
      toast.error('Price must be in multiples of 0.25');
      return;
    }

    // Find matching slab
    const slabs = auction.retentionSlabs || [];
    const slabIndex = slabs.findIndex(s => s >= price);
    if (slabIndex === -1) {
      toast.error('Price does not match any retention slab');
      return;
    }

    socket.emit('team:retain-player', {
      playerId: selectedPlayer.id,
      price: price,
      slabIndex: slabIndex
    });

    setShowRetentionModal(false);
    setSelectedPlayer(null);
    setRetentionPrice('');
  };

  if (!room || !auction || !auction.hasRetentions) {
    return <div className="min-h-screen flex items-center justify-center">Retention phase not available</div>;
  }

  const teamRetentions = team?.retentions || [];
  const remainingRetentions = (team?.maxRetentions || 0) - teamRetentions.length;

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Retention Phase</h1>
          <p className="text-gray-400">Room: {room.name}</p>
        </motion.div>

        {team && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card mb-8"
          >
            <h2 className="text-2xl font-bold mb-4">{team.name}</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-400">Retentions Used</div>
                <div className="text-3xl font-bold">
                  {teamRetentions.length} / {team.maxRetentions}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Remaining</div>
                <div className="text-3xl font-bold text-green-400">
                  {remainingRetentions}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="card mb-8">
          <h2 className="text-2xl font-bold mb-4">Retention Price Slabs</h2>
          <div className="flex flex-wrap gap-4">
            {auction.retentionSlabs?.map((slab, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.1 }}
                className="px-6 py-3 bg-blue-600 rounded-lg font-bold"
              >
                {slab} Cr
              </motion.div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-2xl font-bold mb-6">Available Players</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {players.map((player) => {
              const isRetained = teamRetentions.some(r => r.playerId === player.id);
              return (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ scale: 1.02 }}
                  className={`glass rounded-lg p-4 ${isRetained ? 'border-2 border-green-500' : ''}`}
                >
                  {player.photo && (
                    <img
                      src={player.photo}
                      alt={player.name}
                      className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                    />
                  )}
                  <h3 className="font-bold text-center mb-2">{player.name}</h3>
                  <p className="text-sm text-gray-400 text-center mb-4">{player.role}</p>
                  {isRetained ? (
                    <div className="flex items-center justify-center gap-2 text-green-400">
                      <CheckCircle className="w-5 h-5" />
                      <span>Retained</span>
                    </div>
                  ) : remainingRetentions > 0 ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleRetainPlayer(player)}
                      className="btn-primary w-full"
                    >
                      Retain
                    </motion.button>
                  ) : (
                    <div className="text-center text-gray-500">Limit Reached</div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Retention Modal */}
      <AnimatePresence>
        {showRetentionModal && selectedPlayer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowRetentionModal(false)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              onClick={(e) => e.stopPropagation()}
              className="card max-w-md w-full"
            >
              <h2 className="text-2xl font-bold mb-4">Retain Player</h2>
              <div className="mb-6">
                <p className="text-lg font-semibold mb-2">{selectedPlayer.name}</p>
                <p className="text-gray-400">{selectedPlayer.role}</p>
              </div>
              <div className="mb-6">
                <label className="block mb-2">Select Retention Price (Cr)</label>
                <select
                  value={retentionPrice}
                  onChange={(e) => setRetentionPrice(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select price slab</option>
                  {auction.retentionSlabs?.map((slab, index) => (
                    <option key={index} value={slab}>
                      {slab} Cr
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowRetentionModal(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={confirmRetention}
                  className="btn-primary flex-1"
                  disabled={!retentionPrice}
                >
                  Confirm
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RetentionPhase;

