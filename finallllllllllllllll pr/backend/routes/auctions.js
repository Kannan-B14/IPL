import express from 'express';
import { prisma } from '../server.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get auction for a room
router.get('/room/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;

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
                team: {
                  select: {
                    id: true,
                    name: true,
                    logo: true
                  }
                }
              },
              orderBy: {
                createdAt: 'desc'
              },
              take: 1
            }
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
            },
            player: {
              select: {
                id: true,
                name: true,
                role: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    res.json({ auction });
  } catch (error) {
    console.error('Get auction error:', error);
    res.status(500).json({ error: 'Failed to fetch auction' });
  }
});

// Get retention status for a room
router.get('/room/:roomId/retentions', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        teams: {
          include: {
            retentions: {
              include: {
                player: true
              }
            },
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

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    const retentionStatus = room.teams.map(team => ({
      teamId: team.id,
      teamName: team.name,
      maxRetentions: team.maxRetentions,
      retentionsUsed: team.retentions.length,
      isCompleted: team.retentions.length >= team.maxRetentions,
      retentions: team.retentions
    }));

    res.json({
      hasRetentions: room.auction?.hasRetentions || false,
      retentionCompleted: room.auction?.retentionCompleted || false,
      teams: retentionStatus
    });
  } catch (error) {
    console.error('Get retentions error:', error);
    res.status(500).json({ error: 'Failed to fetch retentions' });
  }
});

// Get RTM status for a player
router.get('/player/:playerId/rtm', async (req, res) => {
  try {
    const { playerId } = req.params;

    const player = await prisma.player.findUnique({
      where: { id: playerId },
      include: {
        previousTeam: {
          include: {
            room: true
          }
        },
        rtms: {
          where: {
            status: 'PENDING'
          },
          include: {
            rtmTeam: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            },
            originalTeam: {
              select: {
                id: true,
                name: true,
                logo: true
              }
            }
          }
        }
      }
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    res.json({
      player,
      eligibleTeam: player.previousTeam,
      pendingRTMs: player.rtms
    });
  } catch (error) {
    console.error('Get RTM error:', error);
    res.status(500).json({ error: 'Failed to fetch RTM status' });
  }
});

export default router;

