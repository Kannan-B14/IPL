import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Trophy, Users, Clock, TrendingUp } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const [stats, setStats] = useState({ liveRooms: 0, lookingForPlayers: 0, activeAuctions: 0 });
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [authData, setAuthData] = useState({ username: '', email: '', password: '' });

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/rooms/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Fetch stats error:', error);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    let result;
    if (isLogin) {
      result = await login(authData.username, authData.password);
    } else {
      result = await register(authData.username, authData.email, authData.password);
    }
    if (result.success) {
      setShowAuth(false);
      setAuthData({ username: '', email: '', password: '' });
    }
  };

  const handleEnterAuction = () => {
    if (user) {
      navigate('/rooms');
    } else {
      setShowAuth(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute top-20 left-20 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
        <motion.div
          className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl"
          animate={{
            x: [0, -100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </div>

      <div className="relative z-10 max-w-6xl w-full">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <motion.h1
            className="text-7xl font-bold mb-4 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent"
            animate={{
              backgroundPosition: ['0%', '100%'],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              repeatType: "reverse"
            }}
          >
            IPL AUCTION GAME
          </motion.h1>
          <p className="text-2xl text-gray-300 mb-8">
            Real-Time Multiplayer Auction Platform
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="card text-center"
          >
            <Users className="w-12 h-12 mx-auto mb-4 text-blue-400" />
            <div className="text-4xl font-bold text-blue-400 mb-2">{stats.liveRooms}</div>
            <div className="text-gray-400">Live Rooms</div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.05 }}
            className="card text-center"
          >
            <Clock className="w-12 h-12 mx-auto mb-4 text-purple-400" />
            <div className="text-4xl font-bold text-purple-400 mb-2">{stats.lookingForPlayers}</div>
            <div className="text-gray-400">Looking for Players</div>
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.05 }}
            className="card text-center"
          >
            <TrendingUp className="w-12 h-12 mx-auto mb-4 text-pink-400" />
            <div className="text-4xl font-bold text-pink-400 mb-2">{stats.activeAuctions}</div>
            <div className="text-gray-400">Active Auctions</div>
          </motion.div>
        </motion.div>

        {/* Enter Auction Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center"
        >
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleEnterAuction}
            className="btn-primary text-2xl px-12 py-6 relative overflow-hidden group"
          >
            <span className="relative z-10 flex items-center gap-3">
              <Trophy className="w-8 h-8" />
              ENTER AUCTION
            </span>
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600"
              initial={{ x: '-100%' }}
              whileHover={{ x: '100%' }}
              transition={{ duration: 0.5 }}
            />
          </motion.button>
        </motion.div>

        {/* Auth Modal */}
        {showAuth && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAuth(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="card max-w-md w-full"
            >
              <h2 className="text-3xl font-bold mb-6 text-center">
                {isLogin ? 'Login' : 'Register'}
              </h2>
              <form onSubmit={handleAuth} className="space-y-4">
                <input
                  type="text"
                  placeholder="Username"
                  value={authData.username}
                  onChange={(e) => setAuthData({ ...authData, username: e.target.value })}
                  className="input-field"
                  required
                />
                {!isLogin && (
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={authData.email}
                    onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                    className="input-field"
                  />
                )}
                <input
                  type="password"
                  placeholder="Password"
                  value={authData.password}
                  onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                  className="input-field"
                  required
                />
                <button type="submit" className="btn-primary w-full">
                  {isLogin ? 'Login' : 'Register'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-center w-full text-gray-400 hover:text-white transition"
                >
                  {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default LandingPage;

