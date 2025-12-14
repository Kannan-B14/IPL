# Quick Start Guide - Option 1

## Step 1: Install Node.js

1. **Download Node.js:**
   - Go to: https://nodejs.org/
   - Download the **LTS (Long Term Support)** version
   - Choose the Windows Installer (.msi)

2. **Install Node.js:**
   - Run the installer
   - Follow the installation wizard
   - **Important:** Make sure "Add to PATH" is checked during installation

3. **Verify Installation:**
   - Close and reopen your terminal/PowerShell
   - Run these commands to verify:
     ```powershell
     node --version
     npm --version
     ```
   - You should see version numbers (e.g., v18.x.x and 9.x.x)

## Step 2: Install PostgreSQL (if not installed)

1. **Download PostgreSQL:**
   - Go to: https://www.postgresql.org/download/windows/
   - Download the installer

2. **Install PostgreSQL:**
   - Run the installer
   - Remember the password you set for the `postgres` user
   - Default port: 5432

3. **Create Database:**
   - Open pgAdmin or use psql command line
   - Create a database named `ipl_auction`
   - Or update `DATABASE_URL` in `backend/.env` with your credentials

## Step 3: Install Redis (if not installed)

**Option A: Using Docker (Easiest)**
```powershell
docker run -d -p 6379:6379 --name redis redis:7-alpine
```

**Option B: Download Redis for Windows**
- Go to: https://github.com/microsoftarchive/redis/releases
- Download and install
- Or use WSL2 with Redis

**Option C: Use Redis Cloud (Free tier available)**
- Sign up at: https://redis.com/try-free/
- Update `REDIS_URL` in `backend/.env`

## Step 4: Run the Application

Once Node.js is installed:

1. **Open PowerShell in the project directory**

2. **Run the startup script:**
   ```powershell
   .\start-all.ps1
   ```

   This will:
   - Check if Node.js is installed
   - Install all dependencies automatically
   - Start backend and frontend in separate windows

3. **Or run manually:**

   **Terminal 1 - Backend:**
   ```powershell
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```

   **Terminal 2 - Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

## Step 5: Access the Application

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **API Health Check:** http://localhost:5000/api/health

## Troubleshooting

### "node is not recognized"
- Node.js is not installed or not in PATH
- Restart your terminal after installing Node.js
- Verify with: `node --version`

### Database connection error
- Make sure PostgreSQL is running
- Check `DATABASE_URL` in `backend/.env`
- Verify database exists: `psql -U postgres -l`

### Redis connection error
- Make sure Redis is running
- Check `REDIS_URL` in `backend/.env`
- Test: `redis-cli ping`

### Port already in use
- Change `PORT` in `backend/.env`
- Or kill the process using the port

## What's Next?

1. Register/Login at http://localhost:5173
2. Create a room
3. Select your role (Admin/Team/Spectator)
4. Start the auction!

For detailed setup, see `SETUP.md`


