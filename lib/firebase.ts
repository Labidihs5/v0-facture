"use client"

import { initializeApp, type FirebaseApp } from "firebase/app"
import { getFirestore, type Firestore, connectFirestoreEmulator } from "firebase/firestore"

// Configuration Firebase par défaut (vide)
let firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
}

let app: FirebaseApp | null = null
let db: Firestore | null = null

// Fonction pour obtenir la configuration depuis localStorage
function getFirebaseConfigFromStorage() {
  if (typeof window === "undefined") return null

  try {
    const stored = localStorage.getItem("firebase-config")
    if (stored) {
      const config = JSON.parse(stored)
      console.log("🔧 Firebase config loaded from localStorage")
      return config
    }
  } catch (error) {
    console.error("❌ Error loading Firebase config from localStorage:", error)
  }
  return null
}

// Fonction pour sauvegarder la configuration dans localStorage
export function saveFirebaseConfigToStorage(config: any) {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem("firebase-config", JSON.stringify(config))
    console.log("💾 Firebase config saved to localStorage")
  } catch (error) {
    console.error("❌ Error saving Firebase config to localStorage:", error)
  }
}

// Fonction pour obtenir la configuration Firebase actuelle
export function getCurrentFirebaseConfig() {
  const storedConfig = getFirebaseConfigFromStorage()
  return storedConfig || firebaseConfig
}

// Fonction pour initialiser Firebase avec une configuration spécifique
export async function initializeFirebaseWithConfig(config: any): Promise<FirebaseApp> {
  try {
    console.log("🔧 Initializing Firebase with new config...")

    // Vérifier que la config est valide
    if (!config.projectId || !config.apiKey) {
      throw new Error("Invalid Firebase configuration: missing projectId or apiKey")
    }

    // Réinitialiser l'instance existante
    await resetFirebase()

    // Initialiser avec la nouvelle config
    app = initializeApp(config, `cnam-app-${Date.now()}`)
    firebaseConfig = { ...config }

    // Sauvegarder la config
    saveFirebaseConfigToStorage(config)

    console.log("✅ Firebase initialized with new config successfully")
    return app
  } catch (error) {
    console.error("❌ Firebase initialization with config failed:", error)
    throw error
  }
}

// Fonction pour initialiser Firebase
export function initializeFirebase(config?: any): FirebaseApp {
  try {
    // Utiliser la config fournie ou celle du localStorage
    const configToUse = config || getFirebaseConfigFromStorage() || firebaseConfig

    // Vérifier que la config est valide
    if (!configToUse.projectId || !configToUse.apiKey) {
      throw new Error("Invalid Firebase configuration: missing projectId or apiKey")
    }

    // Réinitialiser si nécessaire
    if (app) {
      console.log("🔄 Reinitializing Firebase app...")
    }

    app = initializeApp(configToUse, `cnam-app-${Date.now()}`)
    firebaseConfig = configToUse

    // Sauvegarder la config si elle a été fournie
    if (config) {
      saveFirebaseConfigToStorage(config)
    }

    console.log("✅ Firebase initialized successfully")
    return app
  } catch (error) {
    console.error("❌ Firebase initialization failed:", error)
    throw error
  }
}

// Fonction pour obtenir l'instance Firestore
export async function getFirestoreInstance(): Promise<Firestore> {
  try {
    // Si pas d'app, essayer d'initialiser avec la config du localStorage
    if (!app) {
      const storedConfig = getFirebaseConfigFromStorage()
      if (storedConfig) {
        app = initializeFirebase(storedConfig)
      } else {
        throw new Error("No Firebase configuration available")
      }
    }

    // Si pas de db, l'initialiser
    if (!db) {
      db = getFirestore(app)

      // Connecter à l'émulateur si en mode développement
      if (process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true" && typeof window !== "undefined") {
        try {
          connectFirestoreEmulator(db, "localhost", 8080)
          console.log("🔧 Connected to Firestore emulator")
        } catch (error) {
          console.log("ℹ️ Firestore emulator already connected or not available")
        }
      }

      console.log("✅ Firestore instance created")
    }

    return db
  } catch (error) {
    console.error("❌ Error getting Firestore instance:", error)
    throw error
  }
}

// Fonction pour tester la connexion Firebase
export async function testFirebaseConnection(): Promise<boolean> {
  try {
    console.log("🧪 Testing Firebase connection...")

    const db = await getFirestoreInstance()

    // Tenter une opération simple pour tester la connexion
    const testDoc = await import("firebase/firestore").then(({ doc, getDoc }) => getDoc(doc(db, "test", "connection")))

    console.log("✅ Firebase connection test successful")
    return true
  } catch (error) {
    console.error("❌ Firebase connection test failed:", error)
    return false
  }
}

// Fonction pour réinitialiser Firebase
export async function resetFirebase(): Promise<void> {
  try {
    console.log("🔄 Resetting Firebase...")

    // Réinitialiser les instances
    app = null
    db = null

    console.log("✅ Firebase reset completed")
  } catch (error) {
    console.error("❌ Error resetting Firebase:", error)
    throw error
  }
}

// Fonction pour obtenir les diagnostics Firebase
export function getFirebaseDiagnostics() {
  const storedConfig = getFirebaseConfigFromStorage()

  return {
    hasApp: !!app,
    hasDb: !!db,
    hasStoredConfig: !!storedConfig,
    hasValidConfig: !!(storedConfig?.projectId && storedConfig?.apiKey),
    configKeys: storedConfig ? Object.keys(storedConfig) : [],
    projectId: storedConfig?.projectId || "Not configured",
    currentConfig: getCurrentFirebaseConfig(),
  }
}

// Fonction pour effacer la configuration Firebase
export function clearFirebaseConfig(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("firebase-config")
      console.log("🗑️ Firebase config cleared from localStorage")
    } catch (error) {
      console.error("❌ Error clearing Firebase config:", error)
    }
  }
}

// Auto-initialisation côté client
if (typeof window !== "undefined") {
  const storedConfig = getFirebaseConfigFromStorage()
  if (storedConfig && storedConfig.projectId && storedConfig.apiKey) {
    try {
      initializeFirebase(storedConfig)
    } catch (error) {
      console.error("❌ Auto-initialization failed:", error)
    }
  }
}

// Export par défaut pour compatibilité
export default {
  initializeFirebase,
  initializeFirebaseWithConfig,
  getFirestoreInstance,
  getCurrentFirebaseConfig,
  testFirebaseConnection,
  resetFirebase,
  getFirebaseDiagnostics,
  clearFirebaseConfig,
  saveFirebaseConfigToStorage,
}
