import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Trophy, Users, TrendingUp, Award } from 'lucide-react';

const ResultsView = () => {
  const { code } = useParams();
  const { api, user } = useAuth();
  const [room, setRoom] = useState(null);
  const [teams, setTeams] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [team, setTeam] = useState(null);

  useEffect(() => {
    fetchData();
  }, [code]);

  const fetchData = async () => {
    try {
      const [roomRes, teamsRes] = await Promise.all([
        api.get(`/rooms/${code}`),
        api.get(`/teams/room/${code}`)
      ]);
      setRoom(roomRes.data.room);
      setIsAdmin(roomRes.data.room.adminId === user.id);

      // Get detailed team data
      const teamsData = await Promise.all(
        teamsRes.data.teams.map(async (t) => {
          const teamRes = await api.get(`/teams/${t.id}`);
          return teamRes.data.team;
        })
      );

      setTeams(teamsData);

      // Get user's team
      const userTeam = teamsData.find(t => 
        t.members.some(m => m.userId === user.id)
      );
      setTeam(userTeam);
    } catch (error) {
      console.error('Fetch error:', error);
    }
  };

  if (!room || !teams.length) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, type: "spring" }}
            className="inline-block mb-4"
          >
            <Trophy className="w-20 h-20 text-yellow-400" />
          </motion.div>
          <h1 className="text-5xl font-bold mb-2">Auction Results</h1>
          <p className="text-gray-400 text-xl">Room: {room.name}</p>
        </motion.div>

        {team && !isAdmin && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card mb-8"
          >
            <h2 className="text-3xl font-bold mb-6">{team.name}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <div className="text-sm text-gray-400 mb-2">Squad Strength</div>
                <div className="text-4xl font-bold">{team.currentPlayers?.length || 0}</div>
              </div>
              <div>
                <div className="text-sm text-gray-400 mb-2">Average Rating</div>
                <div className="text-4xl font-bold">8.5</div>
              </div>
              <div>
                <div className="text-sm text-gray-400 mb-2">Total Spent</div>
                <div className="text-4xl font-bold">
                  {team.walletLedger
                    .filter(t => t.transactionType !== 'INITIAL')
                    .reduce((sum, t) => sum + parseFloat(t.amount), 0)
                    .toFixed(2)} Cr
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-xl font-bold mb-4">Playing XI</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {team.currentPlayers?.slice(0, 11).map((player) => (
                  <div key={player.id} className="glass rounded-lg p-4 text-center">
                    <p className="font-semibold">{player.name}</p>
                    <p className="text-sm text-gray-400">{player.role}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold mb-4">Squad Overview</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {team.currentPlayers?.map((player) => (
                  <div key={player.id} className="glass rounded-lg p-4">
                    <p className="font-semibold">{player.name}</p>
                    <p className="text-sm text-gray-400">{player.role}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {isAdmin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <h2 className="text-3xl font-bold mb-6">All Teams</h2>
            {teams.map((t, index) => {
              const totalSpent = t.walletLedger
                .filter(ledger => ledger.transactionType !== 'INITIAL')
                .reduce((sum, ledger) => sum + parseFloat(ledger.amount), 0);
              
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="card"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-bold">{t.name}</h3>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">Total Spent</div>
                      <div className="text-2xl font-bold">{totalSpent.toFixed(2)} Cr</div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {t.currentPlayers?.map((player) => {
                      const playerBid = t.bids?.find(b => b.playerId === player.id && b.isSold);
                      return (
                        <div key={player.id} className="glass rounded-lg p-4">
                          <p className="font-semibold">{player.name}</p>
                          <p className="text-sm text-gray-400">{player.role}</p>
                          {playerBid && (
                            <p className="text-sm text-blue-400 mt-2">
                              {parseFloat(playerBid.amount)} Cr
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default ResultsView;

