# Guide complet pour générer l'APK CNAM Facturation

## 🔧 Étapes de diagnostic et génération

### 1. Vérifier l'installation des prérequis

\`\`\`bash
# Vérifier Node.js
node --version

# Vérifier Java
java -version

# Vérifier les variables d'environnement
echo $ANDROID_HOME
echo $JAVA_HOME
\`\`\`

### 2. Installation complète

\`\`\`bash
# Installer les dépendances
npm install

# Installer Capacitor CLI globalement
npm install -g @capacitor/cli

# Vérifier la configuration Capacitor
npx cap doctor
\`\`\`

### 3. Initialisation du projet Android

\`\`\`bash
# Supprimer le dossier android s'il existe
rm -rf android

# Ajouter la plateforme Android
npx cap add android

# Vérifier que le dossier android a été créé
ls -la android/
\`\`\`

### 4. Build et génération de l'APK

\`\`\`bash
# Build Next.js
npm run build

# Synchroniser avec Android
npx cap sync android

# Copier les assets
npx cap copy android

# Générer l'APK debug
cd android
./gradlew assembleDebug

# Ou générer l'APK release
./gradlew assembleRelease
\`\`\`

### 5. Localisation des APK générés

Les APK se trouvent dans :
- **Debug** : `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release** : `android/app/build/outputs/apk/release/app-release-unsigned.apk`

### 6. Commandes de diagnostic en cas d'erreur

\`\`\`bash
# Nettoyer le cache Gradle
cd android && ./gradlew clean

# Vérifier les permissions du script gradlew
chmod +x android/gradlew

# Build avec logs détaillés
cd android && ./gradlew assembleDebug --info --stacktrace

# Vérifier la configuration Capacitor
npx cap doctor

# Lister les devices Android connectés
adb devices
\`\`\`

### 7. Installation de l'APK sur un device

\`\`\`bash
# Via ADB
adb install android/app/build/outputs/apk/debug/app-debug.apk

# Ou copier l'APK sur le téléphone et installer manuellement
\`\`\`

## 🚨 Résolution des problèmes courants

### Erreur "ANDROID_HOME not found"
\`\`\`bash
# Windows
set ANDROID_HOME=C:\Users\%USERNAME%\AppData\Local\Android\Sdk
set PATH=%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools

# macOS/Linux
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/tools
\`\`\`

### Erreur "Java version incompatible"
- Installer Java JDK 17
- Vérifier avec `java -version`

### Erreur "Gradle build failed"
\`\`\`bash
cd android
./gradlew clean
./gradlew assembleDebug --refresh-dependencies
\`\`\`

### Erreur "SDK not found"
- Installer Android SDK via Android Studio
- Ou utiliser : `sdkmanager "platforms;android-34" "build-tools;34.0.0"`

## 📱 Test de l'APK

1. **Activer le mode développeur** sur votre téléphone Android
2. **Activer le débogage USB**
3. **Installer l'APK** via ADB ou manuellement
4. **Tester les fonctionnalités** : scanner QR, génération PDF, base de données

## 🔄 Scripts automatisés

Utilisez ces scripts NPM pour automatiser le processus :

\`\`\`bash
npm run android:init        # Initialise Android
npm run android:build       # Build et sync
npm run android:apk-debug   # Génère APK debug
npm run android:apk         # Génère APK release
