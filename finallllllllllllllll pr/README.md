# IPL Auction Game - Real-Time Multiplayer Auction Platform

A premium, production-ready real-time IPL-style auction game website with complete functionality, animations, and admin controls.

## 🚀 Features

- **Real-Time Bidding**: WebSocket-based real-time bidding system
- **Multi-Room Support**: Create and join public/private rooms
- **Role-Based Access**: Admin, Team, and Spectator roles
- **Retention System**: Team retention with admin-defined price slabs
- **RTM (Right to Match)**: Teams can use RTM to get their previous players back
- **Timer System**: Real-time countdown with admin controls
- **Wallet Management**: Track team purse and spending
- **Spectator Mode**: Watch auctions without participating
- **Results Dashboard**: Team-specific and admin views
- **Premium UI**: Beautiful animations with Framer Motion and TailwindCSS

## 🛠️ Tech Stack

### Frontend
- React 18
- Vite
- TailwindCSS
- Framer Motion
- Socket.IO Client
- React Router
- Zustand (State Management)
- React Hot Toast

### Backend
- Node.js
- Express
- Socket.IO
- PostgreSQL (Prisma ORM)
- Redis (State management, timers, locks)
- JWT Authentication
- Cloudinary (Media storage)

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- npm or yarn

## 🔧 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd ipl-auction-game
```

### 2. Install dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Set up environment variables

#### Backend (.env)

Create `backend/.env`:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ipl_auction?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Server
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
SOCKET_CORS_ORIGIN=http://localhost:5173
```

#### Frontend (.env)

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### 4. Set up database

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# (Optional) Seed database with sample data
# npx prisma db seed
```

### 5. Start Redis

```bash
# Using Docker
docker run -d -p 6379:6379 redis:7-alpine

# Or using local Redis
redis-server
```

### 6. Start the application

#### Development Mode

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

#### Production Mode (Docker)

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🎮 Usage

### 1. Register/Login
- Visit `http://localhost:5173`
- Register a new account or login

### 2. Create or Join Room
- Click "Enter Auction"
- Create a new room or join an existing one
- Set room as public or private (with password)

### 3. Select Role
- **Admin**: Control the auction, set players, manage timer
- **Team**: Join/create a team and participate in bidding
- **Spectator**: Watch the auction without participating

### 4. Admin Flow
- Configure auction settings (with/without retentions)
- Set retention limits and price slabs
- Start retention phase (if enabled)
- Start auction phase
- Set current player
- Control timer
- Mark players as SOLD/UNSOLD

### 5. Team Flow
- Wait for admin to configure auction
- Retain players (if retention phase enabled)
- Bid on players during auction
- Use RTM when eligible
- View results after auction ends

## 📁 Project Structure

```
ipl-auction-game/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── routes/
│   │   ├── auth.js
│   │   ├── rooms.js
│   │   ├── teams.js
│   │   ├── players.js
│   │   └── auctions.js
│   ├── socket/
│   │   └── socketHandler.js
│   ├── middleware/
│   │   └── auth.js
│   ├── utils/
│   │   ├── jwt.js
│   │   └── roomCode.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── RoomSelection.jsx
│   │   │   ├── RoleSelection.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── TeamDashboard.jsx
│   │   │   ├── RetentionPhase.jsx
│   │   │   ├── AuctionPhase.jsx
│   │   │   ├── SpectatorView.jsx
│   │   │   └── ResultsView.jsx
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx
│   │   │   └── SocketContext.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── docker-compose.yml
└── README.md
```

## 🔐 Security Features

- JWT-based authentication with refresh tokens
- Role-based access control
- Socket event validation
- Bid locking via Redis
- Password hashing with bcrypt
- CORS configuration

## 🎨 UI/UX Features

- Premium glassmorphism design
- Smooth animations with Framer Motion
- Responsive design (mobile, tablet, desktop)
- Real-time updates
- Toast notifications
- Loading states
- Error handling

## 📊 Database Schema

- **Users**: User accounts
- **Rooms**: Auction rooms
- **Teams**: Teams in rooms
- **Players**: Player database (supports 627+ players)
- **Auctions**: Auction sessions
- **Bids**: Bidding history
- **Retentions**: Player retentions
- **RTMs**: Right to Match transactions
- **WalletLedger**: Financial transactions
- **MatchResults**: Final results

## 🚀 Deployment

### Environment Setup

1. Set production environment variables
2. Update CORS origins
3. Configure Cloudinary for media
4. Set up SSL certificates
5. Configure reverse proxy (nginx)

### Build for Production

```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

### Docker Deployment

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 📝 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Rooms
- `GET /api/rooms/public` - Get public rooms
- `GET /api/rooms/stats` - Get room statistics
- `POST /api/rooms/create` - Create room
- `GET /api/rooms/:code` - Get room by code
- `POST /api/rooms/:code/join` - Join room

### Teams
- `GET /api/teams/room/:roomId` - Get teams in room
- `POST /api/teams/create` - Create team
- `POST /api/teams/:teamId/join` - Join team
- `GET /api/teams/:teamId` - Get team details

### Socket Events

#### Client → Server
- `join-room` - Join a room
- `leave-room` - Leave a room
- `admin:start-auction` - Start auction
- `admin:start-retention` - Start retention phase
- `admin:start-auction-phase` - Start auction phase
- `admin:set-player` - Set current player
- `admin:start-timer` - Start timer
- `admin:pause-timer` - Pause timer
- `admin:set-timer` - Set timer value
- `admin:sold` - Mark player as sold
- `admin:unsold` - Mark player as unsold
- `team:retain-player` - Retain a player
- `team:place-bid` - Place a bid
- `team:use-rtm` - Use RTM
- `team:respond-rtm` - Respond to RTM

#### Server → Client
- `room-state` - Room state update
- `auction-started` - Auction started
- `retention-started` - Retention phase started
- `auction-phase-started` - Auction phase started
- `player-changed` - Current player changed
- `bid-placed` - New bid placed
- `timer-tick` - Timer countdown
- `player-sold` - Player sold
- `player-unsold` - Player unsold
- `rtm-requested` - RTM requested
- `rtm-accepted` - RTM accepted
- `rtm-rejected` - RTM rejected

## 🐛 Troubleshooting

### Database Connection Issues
- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Run `npx prisma migrate dev`

### Redis Connection Issues
- Check Redis is running
- Verify REDIS_URL in .env
- Test connection: `redis-cli ping`

### Socket.IO Connection Issues
- Check CORS settings
- Verify token is being sent
- Check browser console for errors

## 📄 License

MIT License

## 👥 Contributors

- Your Name

## 🙏 Acknowledgments

- Inspired by crikky.com and playauctiongame.com
- Built with modern web technologies

---

**Note**: This is a production-ready application. Make sure to:
- Change default JWT secrets
- Configure proper CORS origins
- Set up SSL in production
- Use environment-specific configurations
- Regularly update dependencies

