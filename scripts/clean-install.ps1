# Script PowerShell pour nettoyer et installer les dépendances CNAM

Write-Host "🧹 Nettoyage des dépendances..." -ForegroundColor Yellow

# Supprimer node_modules et package-lock.json
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules"
    Write-Host "✅ node_modules supprimé" -ForegroundColor Green
}

if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json"
    Write-Host "✅ package-lock.json supprimé" -ForegroundColor Green
}

# Nettoyer le cache npm
Write-Host "🧹 Nettoyage du cache npm..." -ForegroundColor Yellow
npm cache clean --force

# Installer les dépendances
Write-Host "📦 Installation des dépendances..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Installation réussie!" -ForegroundColor Green
    
    # Vérifier la configuration Capacitor
    Write-Host "🔍 Vérification de Capacitor..." -ForegroundColor Yellow
    npx cap doctor
    
    Write-Host "🚀 Prêt pour le build!" -ForegroundColor Green
    Write-Host "Exécutez: npm run build" -ForegroundColor Cyan
} else {
    Write-Host "❌ Erreur lors de l'installation" -ForegroundColor Red
    Write-Host "Essayez: npm install --legacy-peer-deps" -ForegroundColor Yellow
}
