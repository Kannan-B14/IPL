import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Gavel, Clock, TrendingUp, Users, Coins } from 'lucide-react';

const AuctionPhase = () => {
  const { code } = useParams();
  const { api, user } = useAuth();
  const { socket } = useSocket();
  const [room, setRoom] = useState(null);
  const [auction, setAuction] = useState(null);
  const [team, setTeam] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [timer, setTimer] = useState(30);
  const [winningBid, setWinningBid] = useState(null);
  const [customBid, setCustomBid] = useState('');
  const [showRTMModal, setShowRTMModal] = useState(false);
  const [rtmData, setRtmData] = useState(null);
  const [availablePurse, setAvailablePurse] = useState(125);

  useEffect(() => {
    fetchData();
    if (socket) {
      socket.on('player-changed', (data) => {
        setCurrentPlayer(data.player);
        setAuction(data.auction);
        setWinningBid(data.player.bids?.[0] || null);
      });
      socket.on('bid-placed', (data) => {
        setWinningBid(data.bid);
        setTimer(data.newTimer);
        if (data.bid.teamId === team?.id) {
          fetchTeamData();
        }
      });
      socket.on('timer-tick', (data) => {
        setTimer(data.remaining);
      });
      socket.on('player-sold', (data) => {
        if (data.rtmEligible && data.rtmTeam?.id === team?.id) {
          setRtmData({
            player: data.player,
            originalTeam: data.bid.team,
            originalPrice: data.bid.amount
          });
          setShowRTMModal(true);
        }
        setTimeout(() => {
          fetchData();
        }, 2000);
      });
      socket.on('player-unsold', () => {
        setTimeout(() => {
          fetchData();
        }, 2000);
      });
      socket.on('rtm-requested', (data) => {
        if (data.originalTeamId === team?.id) {
          toast.info('RTM requested for your player!');
        }
      });
      socket.on('rtm-accepted', () => {
        toast.success('RTM accepted!');
        fetchTeamData();
      });
      socket.on('rtm-rejected', () => {
        toast.info('RTM rejected');
      });
    }
    return () => {
      if (socket) {
        socket.off('player-changed');
        socket.off('bid-placed');
        socket.off('timer-tick');
        socket.off('player-sold');
        socket.off('player-unsold');
        socket.off('rtm-requested');
        socket.off('rtm-accepted');
        socket.off('rtm-rejected');
      }
    };
  }, [socket, code, team]);

  const fetchData = async () => {
    try {
      const [roomRes, auctionRes, teamsRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/auctions/room/${code}`),
        api.get(`/teams/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setAuction(auctionRes.data.auction);
      
      const userTeam = teamsRes.data.teams.find(t => 
        t.members.some(m => m.userId === user.id)
      );
      setTeam(userTeam);
      
      if (auctionRes.data.auction?.currentPlayer) {
        setCurrentPlayer(auctionRes.data.auction.currentPlayer);
        setWinningBid(auctionRes.data.auction.currentPlayer.bids?.[0] || null);
      }
      if (auctionRes.data.auction) {
        setTimer(auctionRes.data.auction.timer);
      }
      
      if (userTeam) {
        fetchTeamData();
      }
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  const fetchTeamData = async () => {
    if (!team) return;
    try {
      const response = await api.get(`/teams/${team.id}`);
      const totalSpent = response.data.team.walletLedger
        .filter(t => t.transactionType !== 'INITIAL')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
      setAvailablePurse(parseFloat(response.data.team.purse) - totalSpent);
    } catch (error) {
      console.error('Fetch team error:', error);
    }
  };

  const handleBid = (amount) => {
    if (!team) {
      toast.error('You are not part of a team');
      return;
    }

    const bidAmount = parseFloat(amount);
    if (isNaN(bidAmount) || bidAmount <= 0) {
      toast.error('Invalid bid amount');
      return;
    }

    if (bidAmount > availablePurse) {
      toast.error('Insufficient purse');
      return;
    }

    if (bidAmount % 0.25 !== 0) {
      toast.error('Bid must be in multiples of 0.25');
      return;
    }

    if (winningBid && bidAmount <= parseFloat(winningBid.amount)) {
      toast.error('Bid must be higher than current bid');
      return;
    }

    socket.emit('team:place-bid', { amount: bidAmount });
  };

  const handleQuickBid = (increment) => {
    if (!winningBid) {
      handleBid(parseFloat(currentPlayer?.basePrice || 0) + increment);
    } else {
      handleBid(parseFloat(winningBid.amount) + increment);
    }
  };

  const handleRTM = () => {
    if (!rtmData || !team) return;
    
    const rtmPrice = parseFloat(customBid);
    if (isNaN(rtmPrice) || rtmPrice <= 0) {
      toast.error('Invalid RTM price');
      return;
    }

    if (rtmPrice > availablePurse) {
      toast.error('Insufficient purse');
      return;
    }

    if (rtmPrice % 0.25 !== 0) {
      toast.error('Price must be in multiples of 0.25');
      return;
    }

    socket.emit('team:use-rtm', {
      playerId: rtmData.player.id,
      rtmPrice: rtmPrice
    });

    setShowRTMModal(false);
    setRtmData(null);
    setCustomBid('');
  };

  const handleRespondRTM = (rtmId, accept) => {
    socket.emit('team:respond-rtm', { rtmId, accept });
  };

  if (!room || !auction) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Auction Phase</h1>
          <p className="text-gray-400">Room: {room.name}</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Current Player Card */}
          <div className="lg:col-span-2">
            <motion.div
              key={currentPlayer?.id}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="card mb-6"
            >
              {currentPlayer ? (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-3xl font-bold mb-2">Current Player</h2>
                      <p className="text-gray-400">{currentPlayer.set}</p>
                    </div>
                    <motion.div
                      animate={{ scale: timer <= 5 ? [1, 1.2, 1] : 1 }}
                      transition={{ duration: 0.5, repeat: timer <= 5 ? Infinity : 0 }}
                      className="flex items-center gap-2 text-4xl font-bold"
                    >
                      <Clock className="w-8 h-8" />
                      {timer}s
                    </motion.div>
                  </div>

                  {currentPlayer.photo && (
                    <img
                      src={currentPlayer.photo}
                      alt={currentPlayer.name}
                      className="w-48 h-48 rounded-full mx-auto mb-6 object-cover"
                    />
                  )}

                  <h3 className="text-4xl font-bold text-center mb-2">{currentPlayer.name}</h3>
                  <p className="text-center text-gray-400 mb-4 text-xl">{currentPlayer.role}</p>
                  <p className="text-center text-2xl mb-6">
                    Base Price: <span className="font-bold">{parseFloat(currentPlayer.basePrice)} Cr</span>
                  </p>

                  {winningBid && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="bg-green-500/20 border-2 border-green-500 rounded-lg p-4 mb-6"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-400">Current Bid</p>
                          <p className="text-3xl font-bold">{parseFloat(winningBid.amount)} Cr</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-400">By</p>
                          <p className="text-xl font-bold">{winningBid.team.name}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </>
              ) : (
                <div className="text-center py-20 text-gray-400">
                  <Gavel className="w-16 h-16 mx-auto mb-4" />
                  <p className="text-xl">Waiting for next player...</p>
                </div>
              )}
            </motion.div>

            {/* Bidding Interface */}
            {team && currentPlayer && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card"
              >
                <h3 className="text-2xl font-bold mb-6">Place Bid</h3>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {[0.25, 0.5, 1, 2].map((inc) => (
                    <motion.button
                      key={inc}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleQuickBid(inc)}
                      className="btn-secondary"
                    >
                      +{inc} Cr
                    </motion.button>
                  ))}
                </div>

                <div className="flex gap-4 mb-4">
                  <input
                    type="number"
                    placeholder="Custom bid amount"
                    value={customBid}
                    onChange={(e) => setCustomBid(e.target.value)}
                    className="input-field flex-1"
                    step="0.25"
                    min={winningBid ? parseFloat(winningBid.amount) + 0.25 : parseFloat(currentPlayer.basePrice)}
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleBid(customBid)}
                    className="btn-primary"
                  >
                    Bid
                  </motion.button>
                </div>

                <div className="text-center text-sm text-gray-400">
                  Available Purse: <span className="font-bold text-white">{availablePurse.toFixed(2)} Cr</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Team Purse */}
            {team && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="card"
              >
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Coins className="w-6 h-6" />
                  {team.name}
                </h3>
                <div className="text-3xl font-bold mb-2">{availablePurse.toFixed(2)} Cr</div>
                <div className="text-sm text-gray-400">Available</div>
              </motion.div>
            )}

            {/* Recent Bids */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="card"
            >
              <h3 className="text-xl font-bold mb-4">Recent Activity</h3>
              <div className="space-y-2 text-sm">
                {/* Recent bids would be shown here */}
                <p className="text-gray-400">Bidding activity will appear here</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* RTM Modal */}
      <AnimatePresence>
        {showRTMModal && rtmData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowRTMModal(false)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              onClick={(e) => e.stopPropagation()}
              className="card max-w-md w-full"
            >
              <h2 className="text-2xl font-bold mb-4">Right to Match (RTM)</h2>
              <div className="mb-6">
                <p className="text-lg font-semibold mb-2">{rtmData.player.name}</p>
                <p className="text-gray-400 mb-4">
                  Sold to {rtmData.originalTeam.name} for {parseFloat(rtmData.originalPrice)} Cr
                </p>
                <p className="text-sm text-gray-400 mb-4">
                  You can use RTM to get this player back. Enter your RTM price:
                </p>
                <input
                  type="number"
                  placeholder="RTM Price (Cr)"
                  value={customBid}
                  onChange={(e) => setCustomBid(e.target.value)}
                  className="input-field mb-4"
                  step="0.25"
                  min={parseFloat(rtmData.originalPrice)}
                />
              </div>
              <div className="flex gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setShowRTMModal(false);
                    setRtmData(null);
                    setCustomBid('');
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleRTM}
                  className="btn-primary flex-1"
                  disabled={!customBid}
                >
                  Use RTM
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AuctionPhase;

