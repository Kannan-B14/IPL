# Node.js Installation Helper Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Node.js Installation Guide" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "To install Node.js:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Open your web browser" -ForegroundColor White
Write-Host "2. Go to: https://nodejs.org/" -ForegroundColor Cyan
Write-Host "3. Download the LTS (Long Term Support) version" -ForegroundColor White
Write-Host "4. Run the installer (.msi file)" -ForegroundColor White
Write-Host "5. Follow the installation wizard" -ForegroundColor White
Write-Host "6. IMPORTANT: Make sure 'Add to PATH' is checked!" -ForegroundColor Yellow
Write-Host "7. Complete the installation" -ForegroundColor White
Write-Host "8. RESTART your PowerShell/terminal" -ForegroundColor Yellow
Write-Host "9. Run this script again to verify: .\check-setup.ps1" -ForegroundColor White
Write-Host ""

Write-Host "Alternative: Using Chocolatey (if installed)" -ForegroundColor Cyan
Write-Host "  choco install nodejs-lts" -ForegroundColor White
Write-Host ""

Write-Host "Alternative: Using Winget (Windows 10/11)" -ForegroundColor Cyan
Write-Host "  winget install OpenJS.NodeJS.LTS" -ForegroundColor White
Write-Host ""

Write-Host "After installation, verify with:" -ForegroundColor Yellow
Write-Host "  node --version" -ForegroundColor White
Write-Host "  npm --version" -ForegroundColor White
Write-Host ""

# Try to open the download page
Write-Host "Opening Node.js download page..." -ForegroundColor Cyan
Start-Process "https://nodejs.org/"

Write-Host ""
Write-Host "Press any key after you've installed Node.js to check installation..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Check if Node.js is now installed
Write-Host ""
Write-Host "Checking installation..." -ForegroundColor Cyan
try {
    $nodeVersion = node --version
    $npmVersion = npm --version
    Write-Host "SUCCESS! Node.js is installed:" -ForegroundColor Green
    Write-Host "  Node.js: $nodeVersion" -ForegroundColor Green
    Write-Host "  npm: $npmVersion" -ForegroundColor Green
    Write-Host ""
    Write-Host "You can now run: .\start-all.ps1" -ForegroundColor Cyan
} catch {
    Write-Host "Node.js is not yet installed or not in PATH." -ForegroundColor Red
    Write-Host "Please:" -ForegroundColor Yellow
    Write-Host "  1. Complete the installation" -ForegroundColor White
    Write-Host "  2. RESTART your PowerShell" -ForegroundColor Yellow
    Write-Host "  3. Run: .\check-setup.ps1" -ForegroundColor White
}

