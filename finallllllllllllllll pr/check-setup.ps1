# Setup Checker Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  IPL Auction Game - Setup Checker" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$allGood = $true

# Check Node.js
Write-Host "Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "  ✓ Node.js installed: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ Node.js NOT installed" -ForegroundColor Red
    Write-Host "    Download from: https://nodejs.org/" -ForegroundColor Yellow
    $allGood = $false
}

# Check npm
Write-Host "Checking npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "  ✓ npm installed: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "  ✗ npm NOT installed" -ForegroundColor Red
    $allGood = $false
}

Write-Host ""

# Check PostgreSQL (optional check)
Write-Host "Checking PostgreSQL connection..." -ForegroundColor Yellow
try {
    $pgTest = Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue
    if ($pgTest.TcpTestSucceeded) {
        Write-Host "  ✓ PostgreSQL is running on port 5432" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ PostgreSQL may not be running on port 5432" -ForegroundColor Yellow
        Write-Host "    Make sure PostgreSQL is installed and running" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠ Could not check PostgreSQL connection" -ForegroundColor Yellow
}

Write-Host ""

# Check Redis (optional check)
Write-Host "Checking Redis connection..." -ForegroundColor Yellow
try {
    $redisTest = Test-NetConnection -ComputerName localhost -Port 6379 -WarningAction SilentlyContinue
    if ($redisTest.TcpTestSucceeded) {
        Write-Host "  ✓ Redis is running on port 6379" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ Redis may not be running on port 6379" -ForegroundColor Yellow
        Write-Host "    Start with: docker run -d -p 6379:6379 redis:7-alpine" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠ Could not check Redis connection" -ForegroundColor Yellow
}

Write-Host ""

# Check environment files
Write-Host "Checking environment files..." -ForegroundColor Yellow
if (Test-Path "backend\.env") {
    Write-Host "  ✓ backend/.env exists" -ForegroundColor Green
} else {
    Write-Host "  ⚠ backend/.env not found (will be created)" -ForegroundColor Yellow
}

if (Test-Path "frontend\.env") {
    Write-Host "  ✓ frontend/.env exists" -ForegroundColor Green
} else {
    Write-Host "  ⚠ frontend/.env not found (will be created)" -ForegroundColor Yellow
}

Write-Host ""

# Check dependencies
Write-Host "Checking dependencies..." -ForegroundColor Yellow
if (Test-Path "backend\node_modules") {
    Write-Host "  ✓ Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ⚠ Backend dependencies not installed" -ForegroundColor Yellow
    Write-Host "    Run: cd backend; npm install" -ForegroundColor Yellow
}

if (Test-Path "frontend\node_modules") {
    Write-Host "  ✓ Frontend dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ⚠ Frontend dependencies not installed" -ForegroundColor Yellow
    Write-Host "    Run: cd frontend; npm install" -ForegroundColor Yellow
}

Write-Host ""

# Summary
Write-Host "========================================" -ForegroundColor Cyan
if ($allGood) {
    Write-Host "  Ready to start!" -ForegroundColor Green
    Write-Host "  Run: .\start-all.ps1" -ForegroundColor Cyan
} else {
    Write-Host "  Please install missing prerequisites" -ForegroundColor Yellow
    Write-Host "  See QUICK_START.md for instructions" -ForegroundColor Yellow
}
Write-Host "========================================" -ForegroundColor Cyan

