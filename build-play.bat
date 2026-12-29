@echo off
setlocal EnableExtensions
title GO-GO Ride - build for Google Play
cd /d "%~dp0"

rem One click for the Google Play file: play-store\GO-GO-Ride.aab, signed with the same key as the APK.
rem It uses the version number in go-go-ride apk\android\app\build.gradle. Play Console refuses a
rem version it already has, so run release-app.bat first when there is a new version.
rem Nothing is published: upload the file yourself in Play Console.

set "GOGO_STORE=play"
call "%~dp0go-go-ride apk\build-apk.bat" https://go-goride.com/api
