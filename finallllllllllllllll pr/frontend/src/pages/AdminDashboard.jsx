import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Play, Pause, Clock, Users, Settings, CheckCircle, XCircle } from 'lucide-react';

const AdminDashboard = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  const { socket } = useSocket();
  const [room, setRoom] = useState(null);
  const [auction, setAuction] = useState(null);
  const [teams, setTeams] = useState([]);
  const [showStartModal, setShowStartModal] = useState(false);
  const [config, setConfig] = useState({
    hasRetentions: false,
    maxRetentions: 6,
    maxRTMs: 4,
    retentionSlabs: [18, 14, 11, 8, 6, 4],
    timer: 30
  });
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [timer, setTimer] = useState(30);
  const [timerStatus, setTimerStatus] = useState('PAUSED');

  useEffect(() => {
    fetchData();
    if (socket) {
      socket.on('auction-started', (data) => {
        setAuction(data.auction);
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
      socket.on('player-changed', (data) => {
        setCurrentPlayer(data.player);
        setAuction(data.auction);
      });
      socket.on('timer-tick', (data) => {
        setTimer(data.remaining);
      });
      socket.on('timer-started', (data) => {
        setTimer(data.timer);
        setTimerStatus(data.status);
      });
      socket.on('timer-paused', () => {
        setTimerStatus('PAUSED');
      });
    }
    return () => {
      if (socket) {
        socket.off('auction-started');
        socket.off('retention-started');
        socket.off('auction-phase-started');
        socket.off('player-changed');
        socket.off('timer-tick');
        socket.off('timer-started');
        socket.off('timer-paused');
      }
    };
  }, [socket, code]);

  const fetchData = async () => {
    try {
      const [roomRes, auctionRes, teamsRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/auctions/room/${code}`),
        api.get(`/teams/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setAuction(auctionRes.data.auction);
      setTeams(teamsRes.data.teams);
      if (auctionRes.data.auction?.currentPlayerId) {
        setCurrentPlayer(auctionRes.data.auction.currentPlayer);
      }
      if (auctionRes.data.auction) {
        setTimer(auctionRes.data.auction.timer);
        setTimerStatus(auctionRes.data.auction.timerStatus);
      }
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  const handleStartAuction = () => {
    if (!config.hasRetentions && !confirm('Start auction without retentions?')) {
      return;
    }
    socket.emit('admin:start-auction', {
      hasRetentions: config.hasRetentions,
      maxRetentions: config.maxRetentions,
      maxRTMs: config.maxRTMs,
      retentionSlabs: config.retentionSlabs,
      timer: config.timer
    });
    setShowStartModal(false);
  };

  const handleStartRetention = () => {
    socket.emit('admin:start-retention');
  };

  const handleStartAuctionPhase = () => {
    socket.emit('admin:start-auction-phase');
  };

  const handleStartTimer = () => {
    socket.emit('admin:start-timer');
  };

  const handlePauseTimer = () => {
    socket.emit('admin:pause-timer');
  };

  const handleSetTimer = (value) => {
    socket.emit('admin:set-timer', { timer: value });
  };

  const handleSetPlayer = (playerId) => {
    socket.emit('admin:set-player', { playerId });
  };

  const handleSold = (playerId, teamId) => {
    socket.emit('admin:sold', { playerId, teamId });
  };

  const handleUnsold = (playerId) => {
    socket.emit('admin:unsold', { playerId });
  };

  if (!room || room.adminId !== user.id) {
    return <div className="min-h-screen flex items-center justify-center">Unauthorized</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-gray-400">Room: {room.name} ({room.code})</p>
        </motion.div>

        {!auction && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card mb-8"
          >
            <h2 className="text-2xl font-bold mb-6">Start Auction</h2>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowStartModal(true)}
              className="btn-primary"
            >
              Configure & Start
            </motion.button>
          </motion.div>
        )}

        {auction && !auction.retentionCompleted && auction.hasRetentions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card mb-8"
          >
            <h2 className="text-2xl font-bold mb-4">Retention Phase</h2>
            <div className="flex gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleStartRetention}
                className="btn-primary"
              >
                Start Retention Phase
              </motion.button>
              {room.status === 'RETENTION' && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleStartAuctionPhase}
                  className="btn-secondary"
                >
                  Start Auction Phase
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {auction && room.status === 'AUCTION' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card mb-8"
          >
            <h2 className="text-2xl font-bold mb-4">Auction Controls</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block mb-2">Timer</label>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    value={timer}
                    onChange={(e) => setTimer(parseInt(e.target.value))}
                    onBlur={(e) => handleSetTimer(parseInt(e.target.value))}
                    className="input-field w-24"
                    min="0"
                  />
                  {timerStatus === 'RUNNING' ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handlePauseTimer}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <Pause className="w-4 h-4" />
                      Pause
                    </motion.button>
                  ) : (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleStartTimer}
                      className="btn-primary flex items-center gap-2"
                    >
                      <Play className="w-4 h-4" />
                      Start
                    </motion.button>
                  )}
                </div>
              </div>
              {currentPlayer && (
                <div>
                  <div className="mb-4">
                    <p className="text-sm text-gray-400">Current Player</p>
                    <p className="text-xl font-bold">{currentPlayer.name}</p>
                  </div>
                  <div className="flex gap-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        const winningBid = currentPlayer.bids?.[0];
                        if (winningBid) {
                          handleSold(currentPlayer.id, winningBid.teamId);
                        }
                      }}
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      SOLD
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleUnsold(currentPlayer.id)}
                      className="btn-secondary flex-1 flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      UNSOLD
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        <div className="card">
          <h2 className="text-2xl font-bold mb-6">Teams Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <motion.div
                key={team.id}
                whileHover={{ scale: 1.02 }}
                className="glass rounded-lg p-4"
              >
                <h3 className="font-bold mb-2">{team.name}</h3>
                <div className="text-sm text-gray-400 space-y-1">
                  <div>Retentions: {team.retentionsUsed} / {team.maxRetentions}</div>
                  <div>RTMs: {team.rtmsUsed} / {team.maxRTMs}</div>
                  <div>Players: {team._count?.currentPlayers || 0}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Start Auction Modal */}
      <AnimatePresence>
        {showStartModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowStartModal(false)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              onClick={(e) => e.stopPropagation()}
              className="card max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-2xl font-bold mb-6">Configure Auction</h2>
              <div className="space-y-6">
                <div>
                  <label className="flex items-center gap-2 mb-4">
                    <input
                      type="checkbox"
                      checked={config.hasRetentions}
                      onChange={(e) => setConfig({ ...config, hasRetentions: e.target.checked })}
                      className="w-5 h-5"
                    />
                    <span>Enable Retentions</span>
                  </label>
                </div>

                {config.hasRetentions && (
                  <>
                    <div>
                      <label className="block mb-2">Max Retentions per Team</label>
                      <input
                        type="number"
                        value={config.maxRetentions}
                        onChange={(e) => setConfig({ ...config, maxRetentions: parseInt(e.target.value) || 0 })}
                        className="input-field"
                        min="0"
                        max="10"
                      />
                    </div>
                    <div>
                      <label className="block mb-2">Max RTMs per Team</label>
                      <input
                        type="number"
                        value={config.maxRTMs}
                        onChange={(e) => setConfig({ ...config, maxRTMs: parseInt(e.target.value) || 0 })}
                        className="input-field"
                        min="0"
                        max="10"
                      />
                    </div>
                    <div>
                      <label className="block mb-2">Retention Price Slabs (Cr)</label>
                      <div className="grid grid-cols-3 gap-2">
                        {config.retentionSlabs.map((slab, index) => (
                          <input
                            key={index}
                            type="number"
                            value={slab}
                            onChange={(e) => {
                              const newSlabs = [...config.retentionSlabs];
                              newSlabs[index] = parseFloat(e.target.value) || 0;
                              setConfig({ ...config, retentionSlabs: newSlabs });
                            }}
                            className="input-field"
                            step="0.25"
                          />
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block mb-2">Timer (seconds)</label>
                  <input
                    type="number"
                    value={config.timer}
                    onChange={(e) => setConfig({ ...config, timer: parseInt(e.target.value) || 30 })}
                    className="input-field"
                    min="10"
                    max="120"
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleStartAuction}
                  className="btn-primary w-full"
                >
                  Start Auction
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;

