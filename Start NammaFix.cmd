@echo off
cd /d "%~dp0"
echo NammaFix meetup demo
echo Open http://127.0.0.1:4178 when the local demo is ready.
echo Keep this window open during your presentation.
call npm run demo
pause
