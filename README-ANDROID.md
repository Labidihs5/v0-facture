# CNAM Facturation - Guide Android

## 🚀 Configuration requise

- **Node.js** 18+
- **Android Studio** avec SDK Android
- **JDK** 11+
- **Capacitor CLI** installé globalement

## 📱 Installation et Build

### 1. Installation des dépendances
\`\`\`bash
npm install --force
\`\`\`

### 2. Build de l'application
\`\`\`bash
npm run build
\`\`\`

### 3. Synchronisation Capacitor
\`\`\`bash
npx cap sync android
\`\`\`

### 4. Ouvrir Android Studio
\`\`\`bash
npx cap open android
\`\`\`

## 🔧 Génération de l'APK

### Dans Android Studio :

1. **Attendre la synchronisation Gradle**
2. **Build > Build Bundle(s) / APK(s) > Build APK(s)**
3. L'APK sera généré dans `android/app/build/outputs/apk/debug/`

### Pour un APK de production :

1. **Build > Generate Signed Bundle / APK**
2. Sélectionner **APK**
3. Créer ou utiliser un keystore existant
4. Configurer les détails de signature

## 🛠️ Scripts disponibles

- `npm run android:build` - Build complet et ouverture d'Android Studio
- `npm run android:sync` - Synchronisation Capacitor uniquement
- `npm run android` - Lancer sur un appareil connecté

## 📋 Permissions Android

L'application demande les permissions suivantes :
- **CAMERA** - Pour scanner les codes QR
- **WRITE_EXTERNAL_STORAGE** - Pour sauvegarder les fichiers
- **READ_EXTERNAL_STORAGE** - Pour lire les fichiers
- **INTERNET** - Pour les connexions réseau
- **VIBRATE** - Pour les retours haptiques

## 🐛 Résolution des problèmes

### Erreur de build Next.js
\`\`\`bash
rm -rf .next out
npm run build
\`\`\`

### Erreur Capacitor
\`\`\`bash
npx cap clean android
npx cap sync android
\`\`\`

### Erreur Gradle
Dans Android Studio : **File > Invalidate Caches and Restart**

## 📦 Structure du projet Android

\`\`\`
android/
├── app/
│   ├── src/main/
│   │   ├── AndroidManifest.xml
│   │   └── res/
│   └── build.gradle
├── gradle/
└── build.gradle
\`\`\`

## 🎯 Fonctionnalités natives

- ✅ Scanner QR Code avec caméra
- ✅ Sauvegarde de fichiers PDF
- ✅ Partage de documents
- ✅ Vibrations haptiques
- ✅ Gestion de la barre de statut
- ✅ Préférences utilisateur persistantes
