@echo off
echo ========================================
echo Finding your IP address for network access
echo ========================================
echo.

echo Your IP addresses:
ipconfig | findstr "IPv4"

echo.
echo ========================================
echo To access the app from other devices:
echo ========================================
echo.
echo 1. Start the development server:
echo    npm run dev
echo.
echo 2. Use one of the IP addresses above:
echo    Web App: http://[YOUR_IP]:3000
echo    API: http://[YOUR_IP]:4001
echo.
echo 3. Demo accounts:
echo    Admin: admin@example.com / password
echo    Manager: manager@example.com / password
echo    Viewer: viewer@example.com / password
echo.
pause
