import express from 'express';
import { prisma } from '../server.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get teams in a room
router.get('/room/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;

    const teams = await prisma.team.findMany({
      where: { roomId },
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
        },
        _count: {
          select: {
            currentPlayers: true,
            retentions: true,
            rtmRTMs: true
          }
        }
      }
    });

    res.json({ teams });
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Failed to fetch teams' });
  }
});

// Create team
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { roomId, name, logo, color } = req.body;

    if (!roomId || !name) {
      return res.status(400).json({ error: 'Room ID and team name required' });
    }

    // Check if room exists and is not full
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        teams: true
      }
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    if (room.teams.length >= room.maxTeams) {
      return res.status(400).json({ error: 'Room is full' });
    }

    // Check if team name already exists in room
    const existingTeam = await prisma.team.findFirst({
      where: {
        roomId,
        name
      }
    });

    if (existingTeam) {
      return res.status(400).json({ error: 'Team name already exists' });
    }

    // Create team
    const team = await prisma.team.create({
      data: {
        roomId,
        name,
        logo,
        color
      }
    });

    // Add user as team member
    await prisma.teamMember.create({
      data: {
        teamId: team.id,
        userId: req.user.id,
        role: 'CAPTAIN'
      }
    });

    // Create initial wallet ledger entry
    await prisma.walletLedger.create({
      data: {
        teamId: team.id,
        transactionType: 'INITIAL',
        amount: 125.00,
        description: 'Initial purse'
      }
    });

    res.json({ team });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team' });
  }
});

// Join team
router.post('/:teamId/join', authenticateToken, async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await prisma.team.findUnique({
      where: { id: teamId }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check if user is already a member
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId: req.user.id
        }
      }
    });

    if (existingMember) {
      return res.json({ team, message: 'Already a member' });
    }

    // Add user as team member
    await prisma.teamMember.create({
      data: {
        teamId,
        userId: req.user.id,
        role: 'MEMBER'
      }
    });

    res.json({ team });
  } catch (error) {
    console.error('Join team error:', error);
    res.status(500).json({ error: 'Failed to join team' });
  }
});

// Get team details
router.get('/:teamId', authenticateToken, async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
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
        },
        currentPlayers: {
          include: {
            bids: {
              where: {
                isWinning: true,
                isSold: true
              },
              orderBy: {
                createdAt: 'desc'
              },
              take: 1
            }
          }
        },
        retentions: {
          include: {
            player: true
          }
        },
        walletLedger: {
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check if user is member or admin
    const isMember = team.members.some(m => m.userId === req.user.id);
    const room = await prisma.room.findUnique({
      where: { id: team.roomId }
    });
    const isAdmin = room?.adminId === req.user.id;

    // Calculate total spent
    const totalSpent = team.walletLedger
      .filter(t => t.transactionType !== 'INITIAL')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const availablePurse = parseFloat(team.purse) - totalSpent;

    res.json({
      team: {
        ...team,
        availablePurse,
        totalSpent,
        canViewDetails: isMember || isAdmin
      }
    });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Failed to fetch team' });
  }
});

export default router;

