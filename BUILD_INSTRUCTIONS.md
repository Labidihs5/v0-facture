# Instructions de Build APK pour CNAM Facturation

## 📋 Prérequis

### 1. Installation des outils
\`\`\`bash
# Node.js (version 18 ou supérieure)
# Télécharger depuis : https://nodejs.org/

# Java JDK 17
# Télécharger depuis : https://adoptium.net/

# Android SDK (via Android Studio ou command line tools)
# Télécharger depuis : https://developer.android.com/studio
\`\`\`

### 2. Variables d'environnement
Ajoutez ces variables à votre système :

**Windows (PowerShell) :**
```powershell
$env:ANDROID_HOME = "C:\Users\[USERNAME]\AppData\Local\Android\Sdk"
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.x-hotspot"
$env:PATH += ";$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\tools;$env:ANDROID_HOME\tools\bin"
