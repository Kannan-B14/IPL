import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import { Gavel, Clock, Eye } from 'lucide-react';

const SpectatorView = () => {
  const { code } = useParams();
  const { api } = useAuth();
  const { socket } = useSocket();
  const [room, setRoom] = useState(null);
  const [auction, setAuction] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [timer, setTimer] = useState(30);
  const [winningBid, setWinningBid] = useState(null);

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
      });
      socket.on('timer-tick', (data) => {
        setTimer(data.remaining);
      });
      socket.on('player-sold', () => {
        setTimeout(() => {
          fetchData();
        }, 2000);
      });
      socket.on('player-unsold', () => {
        setTimeout(() => {
          fetchData();
        }, 2000);
      });
    }
    return () => {
      if (socket) {
        socket.off('player-changed');
        socket.off('bid-placed');
        socket.off('timer-tick');
        socket.off('player-sold');
        socket.off('player-unsold');
      }
    };
  }, [socket, code]);

  const fetchData = async () => {
    try {
      const [roomRes, auctionRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/auctions/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setAuction(auctionRes.data.auction);
      
      if (auctionRes.data.auction?.currentPlayer) {
        setCurrentPlayer(auctionRes.data.auction.currentPlayer);
        setWinningBid(auctionRes.data.auction.currentPlayer.bids?.[0] || null);
      }
      if (auctionRes.data.auction) {
        setTimer(auctionRes.data.auction.timer);
      }
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  if (!room || !auction) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <Eye className="w-10 h-10" />
              Spectator View
            </h1>
            <p className="text-gray-400">Room: {room.name}</p>
          </div>
        </motion.div>

        <motion.div
          key={currentPlayer?.id}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="card"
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
                  className="bg-green-500/20 border-2 border-green-500 rounded-lg p-4"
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
      </div>
    </div>
  );
};

export default SpectatorView;

