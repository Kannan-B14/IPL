# Quick Setup Guide

## Prerequisites

Before running the application, ensure you have:

1. **Node.js 18+** installed
   - Download from: https://nodejs.org/
   - Verify installation: `node --version` and `npm --version`

2. **PostgreSQL 15+** installed and running
   - Download from: https://www.postgresql.org/download/
   - Create a database: `createdb ipl_auction`

3. **Redis** installed and running
   - Download from: https://redis.io/download
   - Or use Docker: `docker run -d -p 6379:6379 redis:7-alpine`

## Installation Steps

### 1. Install Backend Dependencies

```powershell
cd backend
npm install
```

### 2. Install Frontend Dependencies

```powershell
cd ..\frontend
npm install
```

### 3. Set Up Environment Variables

Create `backend/.env` file:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ipl_auction?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
REDIS_URL=redis://localhost:6379
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
SOCKET_CORS_ORIGIN=http://localhost:5173
```

Create `frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000
```

### 4. Set Up Database

```powershell
cd backend
npx prisma generate
npx prisma migrate dev
```

### 5. Start the Application

**Terminal 1 - Backend:**
```powershell
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

### 6. Access the Application

Open your browser and navigate to: `http://localhost:5173`

## Alternative: Using Docker

If you have Docker installed, you can use:

```powershell
docker-compose up -d
```

This will start PostgreSQL, Redis, Backend, and Frontend automatically.

## Troubleshooting

### Node.js not found
- Install Node.js from https://nodejs.org/
- Restart your terminal after installation
- Verify with `node --version`

### PostgreSQL connection error
- Ensure PostgreSQL is running
- Check DATABASE_URL in backend/.env
- Verify database exists: `psql -U postgres -l`

### Redis connection error
- Ensure Redis is running
- Check REDIS_URL in backend/.env
- Test connection: `redis-cli ping`

### Port already in use
- Change PORT in backend/.env
- Or kill the process using the port


