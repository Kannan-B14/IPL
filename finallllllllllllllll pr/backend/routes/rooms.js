import express from 'express';
import { prisma } from '../server.js';
import { authenticateToken } from '../middleware/auth.js';
import { generateRoomCode } from '../utils/roomCode.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// Get all public rooms
router.get('/public', async (req, res) => {
  try {
    const rooms = await prisma.room.findMany({
      where: {
        isPublic: true,
        status: {
          not: 'COMPLETED'
        }
      },
      include: {
        teams: {
          select: {
            id: true,
            name: true,
            logo: true
          }
        },
        admin: {
          select: {
            id: true,
            username: true
          }
        },
        _count: {
          select: {
            teams: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({ rooms });
  } catch (error) {
    console.error('Get public rooms error:', error);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// Get room stats (for landing page)
router.get('/stats', async (req, res) => {
  try {
    const [liveRooms, lookingForPlayers, activeAuctions] = await Promise.all([
      prisma.room.count({
        where: {
          status: {
            in: ['WAITING', 'RETENTION', 'AUCTION']
          }
        }
      }),
      prisma.room.count({
        where: {
          status: 'WAITING'
        }
      }),
      prisma.room.count({
        where: {
          status: 'AUCTION'
        }
      })
    ]);

    res.json({
      liveRooms,
      lookingForPlayers,
      activeAuctions
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Create room
router.post('/create', authenticateToken, async (req, res) => {
  try {
    const { name, isPublic, password, maxTeams } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Room name required' });
    }

    let hashedPassword = null;
    if (!isPublic && password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const code = generateRoomCode();

    const room = await prisma.room.create({
      data: {
        code,
        name,
        isPublic: isPublic !== false,
        password: hashedPassword,
        maxTeams: maxTeams || 10,
        adminId: req.user.id
      },
      include: {
        admin: {
          select: {
            id: true,
            username: true
          }
        }
      }
    });

    res.json({ room });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// Get room by code
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const room = await prisma.room.findUnique({
      where: { code },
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
            },
            _count: {
              select: {
                currentPlayers: true,
                retentions: true
              }
            }
          }
        },
        admin: {
          select: {
            id: true,
            username: true
          }
        },
        auction: {
          include: {
            currentPlayer: true
          }
        }
      }
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json({ room });
  } catch (error) {
    console.error('Get room error:', error);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// Join room
router.post('/:code/join', authenticateToken, async (req, res) => {
  try {
    const { code } = req.params;
    const { password } = req.body;

    const room = await prisma.room.findUnique({
      where: { code },
      include: {
        teams: true
      }
    });

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Check if room is full
    if (room.teams.length >= room.maxTeams) {
      return res.status(400).json({ error: 'Room is full' });
    }

    // Check password for private rooms
    if (!room.isPublic) {
      if (!password) {
        return res.status(400).json({ error: 'Password required' });
      }

      if (!room.password) {
        return res.status(400).json({ error: 'Invalid room configuration' });
      }

      const isValid = await bcrypt.compare(password, room.password);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid password' });
      }
    }

    res.json({ 
      room: {
        id: room.id,
        code: room.code,
        name: room.name,
        status: room.status,
        maxTeams: room.maxTeams,
        teamsCount: room.teams.length
      }
    });
  } catch (error) {
    console.error('Join room error:', error);
    res.status(500).json({ error: 'Failed to join room' });
  }
});

export default router;

