@echo off
:: Run as Administrator
(
echo 127.0.0.1 roblox.com
echo 127.0.0.1 www.roblox.com
echo 127.0.0.1 api.roblox.com
echo 127.0.0.1 clientsettings.roblox.com
echo 127.0.0.1 assetdelivery.roblox.com
echo 127.0.0.1 coblox.com
echo 127.0.0.1 www.coblox.com
echo 127.0.0.1 api.coblox.com
echo 127.0.0.1 clientsettings.coblox.com
echo 127.0.0.1 assetdelivery.coblox.com
) >> C:\Windows\System32\drivers\etc\hosts
echo Done.
pause >nul