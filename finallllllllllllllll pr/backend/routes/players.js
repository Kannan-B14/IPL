import express from 'express';
import { prisma } from '../server.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all players (for admin to load players)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const players = await prisma.player.findMany({
      orderBy: [
        { set: 'asc' },
        { name: 'asc' }
      ]
    });

    res.json({ players });
  } catch (error) {
    console.error('Get players error:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// Bulk create players (admin only)
router.post('/bulk', authenticateToken, async (req, res) => {
  try {
    const { players } = req.body;

    if (!Array.isArray(players) || players.length === 0) {
      return res.status(400).json({ error: 'Players array required' });
    }

    const createdPlayers = await prisma.player.createMany({
      data: players.map(p => ({
        name: p.name,
        role: p.role,
        basePrice: p.basePrice,
        photo: p.photo,
        set: p.set,
        previousTeamId: p.previousTeamId
      })),
      skipDuplicates: true
    });

    res.json({ count: createdPlayers.count });
  } catch (error) {
    console.error('Bulk create players error:', error);
    res.status(500).json({ error: 'Failed to create players' });
  }
});

// Get players for a room/auction
router.get('/room/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;

    const players = await prisma.player.findMany({
      where: {
        OR: [
          { currentTeam: { roomId } },
          { previousTeam: { roomId } },
          { auction: { roomId } }
        ]
      },
      include: {
        currentTeam: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        previousTeam: {
          select: {
            id: true,
            name: true
          }
        },
        bids: {
          where: {
            isWinning: true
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
        },
        retentions: {
          include: {
            team: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: [
        { set: 'asc' },
        { name: 'asc' }
      ]
    });

    res.json({ players });
  } catch (error) {
    console.error('Get room players error:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

export default router;

