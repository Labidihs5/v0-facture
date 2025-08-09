@echo off
echo 🧹 Nettoyage des dependances...

if exist node_modules (
    rmdir /s /q node_modules
    echo ✅ node_modules supprime
)

if exist package-lock.json (
    del package-lock.json
    echo ✅ package-lock.json supprime
)

echo 🧹 Nettoyage du cache npm...
npm cache clean --force

echo 📦 Installation des dependances...
npm install

if %errorlevel% equ 0 (
    echo ✅ Installation reussie!
    echo 🔍 Verification de Capacitor...
    npx cap doctor
    echo 🚀 Pret pour le build!
    echo Executez: npm run build
) else (
    echo ❌ Erreur lors de l'installation
    echo Essayez: npm install --legacy-peer-deps
)

pause
