@echo off
set CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe

if not exist "%CSC%" (
    echo Compiler not found at %CSC%
    echo Checking 32-bit Framework...
    set CSC=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe
)

if not exist "%CSC%" (
    echo Error: .NET Framework compiler not found.
    pause
    exit /b 1
)

echo Found compiler: %CSC%
echo Compiling...

"%CSC%" /target:winexe /out:AutoKill.exe Program.cs

if %errorlevel% equ 0 (
    echo Build Successful: AutoKill.exe
) else (
    echo Build Failed!
)
pause
