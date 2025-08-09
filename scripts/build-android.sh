#!/bin/bash

echo "🚀 Building CNAM Android App..."

# Nettoyer les dépendances
echo "📦 Cleaning dependencies..."
rm -rf node_modules package-lock.json

# Installer les dépendances
echo "📦 Installing dependencies..."
npm install --force

# Build de l'application Next.js
echo "🔨 Building Next.js app..."
npm run build

# Vérifier si le dossier out existe
if [ ! -d "out" ]; then
    echo "❌ Build failed - out directory not found"
    exit 1
fi

# Synchroniser avec Capacitor
echo "📱 Syncing with Capacitor..."
npx cap sync android

# Ouvrir Android Studio
echo "🎯 Opening Android Studio..."
npx cap open android

echo "✅ Build process completed!"
echo "📱 You can now build the APK in Android Studio"
