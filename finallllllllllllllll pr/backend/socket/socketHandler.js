import { authenticateSocket } from '../middleware/auth.js';
import { Server } from 'socket.io';

let ioInstance = null;

export const initializeSocket = (io, prisma, redisClient) => {
  ioInstance = io;

  // Socket authentication middleware
  io.use(authenticateSocket);

  io.on('connection', async (socket) => {
    console.log(`✅ User connected: ${socket.userId}`);

    // Join room
    socket.on('join-room', async ({ roomCode }) => {
      try {
        const room = await prisma.room.findUnique({
          where: { code: roomCode }
        });

        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        socket.join(room.id);
        socket.roomId = room.id;
        socket.roomCode = roomCode;

        // Notify others
        socket.to(room.id).emit('user-joined', {
          userId: socket.userId,
          username: socket.user.username
        });

        // Send room state
        const roomState = await getRoomState(room.id, prisma);
        socket.emit('room-state', roomState);
      } catch (error) {
        console.error('Join room error:', error);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // Leave room
    socket.on('leave-room', () => {
      if (socket.roomId) {
        socket.to(socket.roomId).emit('user-left', {
          userId: socket.userId,
          username: socket.user.username
        });
        socket.leave(socket.roomId);
        socket.roomId = null;
      }
    });

    // Admin: Start auction with/without retentions
    socket.on('admin:start-auction', async ({ hasRetentions, maxRetentions, maxRTMs, retentionSlabs, timer }) => {
      try {
        if (!socket.roomId) {
          socket.emit('error', { message: 'Not in a room' });
          return;
        }

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can start auction' });
          return;
        }

        // Update teams with retention/RTM limits
        if (hasRetentions) {
          await prisma.team.updateMany({
            where: { roomId: socket.roomId },
            data: {
              maxRetentions: maxRetentions || 0,
              maxRTMs: maxRTMs || 0
            }
          });
        }

        // Create or update auction
        const auction = await prisma.auction.upsert({
          where: { roomId: socket.roomId },
          update: {
            hasRetentions,
            retentionSlabs: retentionSlabs || null,
            timer: timer || 30,
            status: hasRetentions ? 'NOT_STARTED' : 'IN_PROGRESS'
          },
          create: {
            roomId: socket.roomId,
            hasRetentions,
            retentionSlabs: retentionSlabs || null,
            timer: timer || 30,
            status: hasRetentions ? 'NOT_STARTED' : 'IN_PROGRESS'
          }
        });

        // Update room status
        await prisma.room.update({
          where: { id: socket.roomId },
          data: {
            status: hasRetentions ? 'RETENTION' : 'AUCTION'
          }
        });

        io.to(socket.roomId).emit('auction-started', {
          auction,
          hasRetentions
        });
      } catch (error) {
        console.error('Start auction error:', error);
        socket.emit('error', { message: 'Failed to start auction' });
      }
    });

    // Admin: Start retention phase
    socket.on('admin:start-retention', async () => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can start retention' });
          return;
        }

        await prisma.room.update({
          where: { id: socket.roomId },
          data: { status: 'RETENTION' }
        });

        io.to(socket.roomId).emit('retention-started');
      } catch (error) {
        console.error('Start retention error:', error);
        socket.emit('error', { message: 'Failed to start retention' });
      }
    });

    // Team: Retain player
    socket.on('team:retain-player', async ({ playerId, price, slabIndex }) => {
      try {
        if (!socket.roomId) return;

        // Get user's team
        const teamMember = await prisma.teamMember.findFirst({
          where: {
            userId: socket.userId,
            team: { roomId: socket.roomId }
          },
          include: { team: true }
        });

        if (!teamMember) {
          socket.emit('error', { message: 'Not a team member' });
          return;
        }

        const team = teamMember.team;

        // Check retention limits
        const retentionCount = await prisma.retention.count({
          where: { teamId: team.id }
        });

        if (retentionCount >= team.maxRetentions) {
          socket.emit('error', { message: 'Retention limit reached' });
          return;
        }

        // Check if already retained
        const existing = await prisma.retention.findUnique({
          where: {
            playerId_teamId: {
              playerId,
              teamId: team.id
            }
          }
        });

        if (existing) {
          socket.emit('error', { message: 'Player already retained' });
          return;
        }

        // Validate price rounding
        const priceDecimal = parseFloat(price);
        if (priceDecimal % 0.25 !== 0) {
          socket.emit('error', { message: 'Price must be in multiples of 0.25' });
          return;
        }

        // Create retention
        const retention = await prisma.retention.create({
          data: {
            playerId,
            teamId: team.id,
            userId: socket.userId,
            price: priceDecimal,
            slabIndex
          },
          include: {
            player: true,
            team: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        });

        // Update wallet ledger
        await prisma.walletLedger.create({
          data: {
            teamId: team.id,
            transactionType: 'RETENTION',
            amount: priceDecimal,
            description: `Retained ${retention.player.name}`,
            relatedId: retention.id
          }
        });

        // Update team purse
        await prisma.team.update({
          where: { id: team.id },
          data: {
            retentionsUsed: retentionCount + 1
          }
        });

        // Update player
        await prisma.player.update({
          where: { id: playerId },
          data: { currentTeamId: team.id }
        });

        // Broadcast to room
        io.to(socket.roomId).emit('player-retained', {
          retention,
          teamId: team.id
        });

        // Check if all teams completed retentions
        await checkRetentionCompletion(socket.roomId, prisma, io);
      } catch (error) {
        console.error('Retain player error:', error);
        socket.emit('error', { message: 'Failed to retain player' });
      }
    });

    // Admin: Start auction phase
    socket.on('admin:start-auction-phase', async () => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can start auction' });
          return;
        }

        await prisma.room.update({
          where: { id: socket.roomId },
          data: { status: 'AUCTION' }
        });

        await prisma.auction.update({
          where: { roomId: socket.roomId },
          data: {
            status: 'IN_PROGRESS',
            retentionCompleted: true
          }
        });

        io.to(socket.roomId).emit('auction-phase-started');
      } catch (error) {
        console.error('Start auction phase error:', error);
        socket.emit('error', { message: 'Failed to start auction phase' });
      }
    });

    // Admin: Set current player
    socket.on('admin:set-player', async ({ playerId }) => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can set player' });
          return;
        }

        const auction = await prisma.auction.update({
          where: { roomId: socket.roomId },
          data: {
            currentPlayerId: playerId,
            timerStatus: 'PAUSED'
          },
          include: {
            currentPlayer: {
              include: {
                previousTeam: {
                  select: {
                    id: true,
                    name: true
                  }
                }
              }
            }
          }
        });

        // Reset all bids for this player
        await prisma.bid.updateMany({
          where: {
            playerId,
            auctionId: auction.id
          },
          data: {
            isWinning: false
          }
        });

        io.to(socket.roomId).emit('player-changed', {
          player: auction.currentPlayer,
          auction
        });
      } catch (error) {
        console.error('Set player error:', error);
        socket.emit('error', { message: 'Failed to set player' });
      }
    });

    // Admin: Start timer
    socket.on('admin:start-timer', async () => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can control timer' });
          return;
        }

        const auction = await prisma.auction.update({
          where: { roomId: socket.roomId },
          data: { timerStatus: 'RUNNING' }
        });

        // Start timer in Redis
        const timerKey = `timer:${socket.roomId}`;
        await redisClient.setEx(timerKey, auction.timer, 'running');

        io.to(socket.roomId).emit('timer-started', {
          timer: auction.timer,
          status: 'RUNNING'
        });

        // Timer countdown
        startTimerCountdown(socket.roomId, auction.timer, io, prisma, redisClient);
      } catch (error) {
        console.error('Start timer error:', error);
        socket.emit('error', { message: 'Failed to start timer' });
      }
    });

    // Admin: Pause timer
    socket.on('admin:pause-timer', async () => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can control timer' });
          return;
        }

        await prisma.auction.update({
          where: { roomId: socket.roomId },
          data: { timerStatus: 'PAUSED' }
        });

        const timerKey = `timer:${socket.roomId}`;
        await redisClient.del(timerKey);

        io.to(socket.roomId).emit('timer-paused');
      } catch (error) {
        console.error('Pause timer error:', error);
        socket.emit('error', { message: 'Failed to pause timer' });
      }
    });

    // Admin: Set timer value
    socket.on('admin:set-timer', async ({ timer }) => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can control timer' });
          return;
        }

        await prisma.auction.update({
          where: { roomId: socket.roomId },
          data: { timer }
        });

        io.to(socket.roomId).emit('timer-updated', { timer });
      } catch (error) {
        console.error('Set timer error:', error);
        socket.emit('error', { message: 'Failed to set timer' });
      }
    });

    // Team: Place bid
    socket.on('team:place-bid', async ({ amount }) => {
      try {
        if (!socket.roomId) return;

        // Get lock key
        const lockKey = `bid-lock:${socket.roomId}`;
        const lock = await redisClient.setNX(lockKey, socket.userId);
        
        if (!lock) {
          socket.emit('error', { message: 'Bid already in progress' });
          return;
        }

        try {
          // Get auction and current player
          const auction = await prisma.auction.findUnique({
            where: { roomId: socket.roomId },
            include: {
              currentPlayer: true
            }
          });

          if (!auction || !auction.currentPlayerId) {
            socket.emit('error', { message: 'No player on auction' });
            return;
          }

          if (auction.status !== 'IN_PROGRESS') {
            socket.emit('error', { message: 'Auction not in progress' });
            return;
          }

          // Get user's team
          const teamMember = await prisma.teamMember.findFirst({
            where: {
              userId: socket.userId,
              team: { roomId: socket.roomId }
            },
            include: { team: true }
          });

          if (!teamMember) {
            socket.emit('error', { message: 'Not a team member' });
            return;
          }

          const team = teamMember.team;

          // Calculate available purse
          const totalSpent = await prisma.walletLedger.aggregate({
            where: {
              teamId: team.id,
              transactionType: { not: 'INITIAL' }
            },
            _sum: { amount: true }
          });

          const availablePurse = parseFloat(team.purse) - (parseFloat(totalSpent._sum.amount) || 0);

          if (parseFloat(amount) > availablePurse) {
            socket.emit('error', { message: 'Insufficient purse' });
            return;
          }

          // Validate amount rounding
          const amountDecimal = parseFloat(amount);
          if (amountDecimal % 0.25 !== 0) {
            socket.emit('error', { message: 'Bid must be in multiples of 0.25' });
            return;
          }

          // Get current winning bid
          const currentWinningBid = await prisma.bid.findFirst({
            where: {
              playerId: auction.currentPlayerId,
              auctionId: auction.id,
              isWinning: true,
              isUndone: false
            },
            orderBy: { amount: 'desc' }
          });

          if (currentWinningBid && parseFloat(amount) <= parseFloat(currentWinningBid.amount)) {
            socket.emit('error', { message: 'Bid must be higher than current bid' });
            return;
          }

          // Mark old winning bid as not winning
          if (currentWinningBid) {
            await prisma.bid.update({
              where: { id: currentWinningBid.id },
              data: { isWinning: false }
            });
          }

          // Create new bid
          const bid = await prisma.bid.create({
            data: {
              auctionId: auction.id,
              playerId: auction.currentPlayerId,
              teamId: team.id,
              userId: socket.userId,
              amount: amountDecimal,
              isWinning: true
            },
            include: {
              team: {
                select: {
                  id: true,
                  name: true,
                  logo: true
                }
              },
              player: {
                select: {
                  id: true,
                  name: true,
                  role: true
                }
              }
            }
          });

          // Reset timer (+10 seconds)
          const newTimer = auction.timer + 10;
          await prisma.auction.update({
            where: { id: auction.id },
            data: { timer: newTimer }
          });

          // Update Redis timer
          const timerKey = `timer:${socket.roomId}`;
          await redisClient.setEx(timerKey, newTimer, 'running');

          // Broadcast bid
          io.to(socket.roomId).emit('bid-placed', {
            bid,
            newTimer
          });

          // Restart timer countdown
          startTimerCountdown(socket.roomId, newTimer, io, prisma, redisClient);
        } finally {
          // Release lock after 1 second
          setTimeout(async () => {
            await redisClient.del(lockKey);
          }, 1000);
        }
      } catch (error) {
        console.error('Place bid error:', error);
        socket.emit('error', { message: 'Failed to place bid' });
      }
    });

    // Admin: Mark player as SOLD
    socket.on('admin:sold', async ({ playerId, teamId }) => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can mark as sold' });
          return;
        }

        const auction = await prisma.auction.findUnique({
          where: { roomId: socket.roomId }
        });

        const winningBid = await prisma.bid.findFirst({
          where: {
            playerId,
            auctionId: auction.id,
            teamId,
            isWinning: true,
            isUndone: false
          },
          include: {
            team: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        });

        if (!winningBid) {
          socket.emit('error', { message: 'No winning bid found' });
          return;
        }

        // Mark bid as sold
        await prisma.bid.update({
          where: { id: winningBid.id },
          data: { isSold: true }
        });

        // Update player
        await prisma.player.update({
          where: { id: playerId },
          data: { currentTeamId: teamId }
        });

        // Update wallet ledger
        await prisma.walletLedger.create({
          data: {
            teamId,
            transactionType: 'BID',
            amount: winningBid.amount,
            description: `Bought ${winningBid.player.name}`,
            relatedId: winningBid.id
          }
        });

        // Check for RTM eligibility
        const player = await prisma.player.findUnique({
          where: { id: playerId },
          include: { previousTeam: true }
        });

        if (player.previousTeamId && player.previousTeamId !== teamId) {
          const previousTeam = await prisma.team.findUnique({
            where: { id: player.previousTeamId },
            include: {
              rtmRTMs: {
                where: {
                  status: 'PENDING'
                }
              }
            }
          });

          if (previousTeam && previousTeam.rtmsUsed < previousTeam.maxRTMs) {
            // RTM eligible
            io.to(socket.roomId).emit('player-sold', {
              player,
              bid: winningBid,
              rtmEligible: true,
              rtmTeam: previousTeam
            });
          } else {
            io.to(socket.roomId).emit('player-sold', {
              player,
              bid: winningBid,
              rtmEligible: false
            });
          }
        } else {
          io.to(socket.roomId).emit('player-sold', {
            player,
            bid: winningBid,
            rtmEligible: false
          });
        }

        // Pause timer
        await prisma.auction.update({
          where: { id: auction.id },
          data: {
            timerStatus: 'PAUSED',
            currentPlayerId: null
          }
        });

        const timerKey = `timer:${socket.roomId}`;
        await redisClient.del(timerKey);
      } catch (error) {
        console.error('Sold error:', error);
        socket.emit('error', { message: 'Failed to mark as sold' });
      }
    });

    // Admin: Mark player as UNSOLD
    socket.on('admin:unsold', async ({ playerId }) => {
      try {
        if (!socket.roomId) return;

        const room = await prisma.room.findUnique({
          where: { id: socket.roomId },
          include: { admin: true }
        });

        if (room.adminId !== socket.userId) {
          socket.emit('error', { message: 'Only admin can mark as unsold' });
          return;
        }

        const auction = await prisma.auction.findUnique({
          where: { roomId: socket.roomId }
        });

        // Mark all bids as undone
        await prisma.bid.updateMany({
          where: {
            playerId,
            auctionId: auction.id
          },
          data: { isUndone: true }
        });

        const player = await prisma.player.findUnique({
          where: { id: playerId }
        });

        io.to(socket.roomId).emit('player-unsold', {
          player
        });

        // Pause timer
        await prisma.auction.update({
          where: { id: auction.id },
          data: {
            timerStatus: 'PAUSED',
            currentPlayerId: null
          }
        });

        const timerKey = `timer:${socket.roomId}`;
        await redisClient.del(timerKey);
      } catch (error) {
        console.error('Unsold error:', error);
        socket.emit('error', { message: 'Failed to mark as unsold' });
      }
    });

    // Team: Use RTM
    socket.on('team:use-rtm', async ({ playerId, rtmPrice }) => {
      try {
        if (!socket.roomId) return;

        // Get user's team
        const teamMember = await prisma.teamMember.findFirst({
          where: {
            userId: socket.userId,
            team: { roomId: socket.roomId }
          },
          include: { team: true }
        });

        if (!teamMember) {
          socket.emit('error', { message: 'Not a team member' });
          return;
        }

        const rtmTeam = teamMember.team;

        // Check RTM availability
        if (rtmTeam.rtmsUsed >= rtmTeam.maxRTMs) {
          socket.emit('error', { message: 'No RTMs remaining' });
          return;
        }

        // Get player and winning bid
        const player = await prisma.player.findUnique({
          where: { id: playerId },
          include: {
            bids: {
              where: {
                isWinning: true,
                isSold: true
              },
              include: {
                team: true
              },
              orderBy: { createdAt: 'desc' },
              take: 1
            }
          }
        });

        if (!player || !player.bids[0]) {
          socket.emit('error', { message: 'Player not found or not sold' });
          return;
        }

        const originalTeam = player.bids[0].team;

        // Validate RTM eligibility
        if (player.previousTeamId !== rtmTeam.id) {
          socket.emit('error', { message: 'Not eligible for RTM' });
          return;
        }

        // Validate price rounding
        const priceDecimal = parseFloat(rtmPrice);
        if (priceDecimal % 0.25 !== 0) {
          socket.emit('error', { message: 'Price must be in multiples of 0.25' });
          return;
        }

        // Create RTM
        const rtm = await prisma.rtm.create({
          data: {
            playerId,
            originalTeamId: originalTeam.id,
            rtmTeamId: rtmTeam.id,
            userId: socket.userId,
            rtmPrice: priceDecimal,
            status: 'PENDING'
          },
          include: {
            player: true,
            originalTeam: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            },
            rtmTeam: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        });

        // Update team RTM count
        await prisma.team.update({
          where: { id: rtmTeam.id },
          data: { rtmsUsed: rtmTeam.rtmsUsed + 1 }
        });

        // Notify original team
        io.to(socket.roomId).emit('rtm-requested', {
          rtm,
          originalTeamId: originalTeam.id
        });
      } catch (error) {
        console.error('Use RTM error:', error);
        socket.emit('error', { message: 'Failed to use RTM' });
      }
    });

    // Team: Accept/Reject RTM
    socket.on('team:respond-rtm', async ({ rtmId, accept }) => {
      try {
        if (!socket.roomId) return;

        const rtm = await prisma.rtm.findUnique({
          where: { id: rtmId },
          include: {
            originalTeam: true,
            rtmTeam: true,
            player: true
          }
        });

        if (!rtm) {
          socket.emit('error', { message: 'RTM not found' });
          return;
        }

        // Check if user is from original team
        const teamMember = await prisma.teamMember.findFirst({
          where: {
            userId: socket.userId,
            teamId: rtm.originalTeamId
          }
        });

        if (!teamMember) {
          socket.emit('error', { message: 'Not authorized' });
          return;
        }

        if (accept) {
          // Accept RTM - player goes to RTM team
          await prisma.rtm.update({
            where: { id: rtmId },
            data: { status: 'ACCEPTED' }
          });

          // Update player
          await prisma.player.update({
            where: { id: rtm.playerId },
            data: { currentTeamId: rtm.rtmTeamId }
          });

          // Refund original team
          const originalBid = await prisma.bid.findFirst({
            where: {
              playerId: rtm.playerId,
              teamId: rtm.originalTeamId,
              isSold: true
            },
            orderBy: { createdAt: 'desc' }
          });

          if (originalBid) {
            await prisma.walletLedger.create({
              data: {
                teamId: rtm.originalTeamId,
                transactionType: 'REFUND',
                amount: originalBid.amount,
                description: `Refund for ${rtm.player.name} (RTM)`,
                relatedId: rtmId
              }
            });
          }

          // Charge RTM team
          await prisma.walletLedger.create({
            data: {
              teamId: rtm.rtmTeamId,
              transactionType: 'RTM',
              amount: rtm.rtmPrice,
              description: `RTM for ${rtm.player.name}`,
              relatedId: rtmId
            }
          });

          io.to(socket.roomId).emit('rtm-accepted', {
            rtm,
            player: rtm.player
          });
        } else {
          // Reject RTM - player stays with original team
          await prisma.rtm.update({
            where: { id: rtmId },
            data: { status: 'REJECTED' }
          });

          // Refund RTM team (RTM count already used)
          await prisma.team.update({
            where: { id: rtm.rtmTeamId },
            data: { rtmsUsed: rtm.rtmTeam.rtmsUsed - 1 }
          });

          io.to(socket.roomId).emit('rtm-rejected', {
            rtm
          });
        }
      } catch (error) {
        console.error('Respond RTM error:', error);
        socket.emit('error', { message: 'Failed to respond to RTM' });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.userId}`);
      if (socket.roomId) {
        socket.to(socket.roomId).emit('user-left', {
          userId: socket.userId,
          username: socket.user.username
        });
      }
    });
  });
};

// Helper functions
async function getRoomState(roomId, prisma) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      teams: {
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true
                }
              }
            }
          }
        }
      },
      auction: {
        include: {
          currentPlayer: {
            include: {
              previousTeam: {
                select: {
                  id: true,
                  name: true
                }
              },
              bids: {
                where: {
                  isWinning: true,
                  isUndone: false
                },
                include: {
                  team: {
                    select: {
                      id: true,
                      name: true,
                      logo: true
                    }
                  }
                },
                orderBy: { createdAt: 'desc' },
                take: 1
              }
            }
          }
        }
      }
    }
  });

  return room;
}

async function startTimerCountdown(roomId, initialTimer, io, prisma, redisClient) {
  const timerKey = `timer:${roomId}`;
  let remaining = initialTimer;

  const interval = setInterval(async () => {
    remaining--;

    if (remaining <= 0) {
      clearInterval(interval);
      await redisClient.del(timerKey);

      // Timer expired - check if there's a winning bid
      const auction = await prisma.auction.findUnique({
        where: { roomId },
        include: {
          currentPlayer: {
            include: {
              bids: {
                where: {
                  isWinning: true,
                  isUndone: false
                },
                include: {
                  team: true
                },
                orderBy: { amount: 'desc' },
                take: 1
              }
            }
          }
        }
      });

      if (auction && auction.currentPlayer) {
        if (auction.currentPlayer.bids.length > 0) {
          // Auto-sell to winning bid
          const winningBid = auction.currentPlayer.bids[0];
          io.to(roomId).emit('timer-expired', {
            player: auction.currentPlayer,
            winningBid
          });
        } else {
          // No bids - unsold
          io.to(roomId).emit('timer-expired', {
            player: auction.currentPlayer,
            unsold: true
          });
        }
      }

      // Update auction status
      await prisma.auction.update({
        where: { roomId },
        data: {
          timerStatus: 'PAUSED'
        }
      });
    } else {
      io.to(roomId).emit('timer-tick', { remaining });
    }
  }, 1000);
}

async function checkRetentionCompletion(roomId, prisma, io) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      teams: {
        include: {
          _count: {
            select: {
              retentions: true
            }
          }
        }
      },
      auction: true
    }
  });

  if (!room.auction?.hasRetentions) return;

  const allCompleted = room.teams.every(team => {
    return team.retentions.length >= team.maxRetentions;
  });

  if (allCompleted) {
    await prisma.auction.update({
      where: { roomId },
      data: { retentionCompleted: true }
    });

    io.to(roomId).emit('retentions-completed');
  }
}

export { ioInstance };

