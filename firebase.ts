"use client"

import { initializeApp, type FirebaseApp, deleteApp, getApps } from "firebase/app"
import { getFirestore, type Firestore, connectFirestoreEmulator, terminate } from "firebase/firestore"

// Configuration Firebase par défaut
let firebaseConfig = {
  apiKey: "AIzaSyCq_xfROglk2WDA9ajkqO-IrZD9M2vdUaM",
  authDomain: "prjcnam.firebaseapp.com",
  projectId: "prjcnam",
  storageBucket: "prjcnam.firebasestorage.app",
  messagingSenderId: "922028137391",
  appId: "1:922028137391:web:cbb9cb064ad3bce425ad5a",
}

let app: FirebaseApp | null = null
let db: Firestore | null = null
let isEmulatorConnected = false
let initializationPromise: Promise<{ app: FirebaseApp; db: Firestore }> | null = null

// Fonction pour valider la configuration Firebase
const validateFirebaseConfig = (config: any): boolean => {
  const requiredFields = ["apiKey", "projectId", "appId"]

  for (const field of requiredFields) {
    if (!config[field] || config[field].trim() === "") {
      console.error(`❌ Missing required Firebase config field: ${field}`)
      return false
    }
  }

  return true
}

// Fonction pour nettoyer les instances Firebase existantes
const cleanupFirebase = async (): Promise<void> => {
  try {
    // Terminer Firestore si actif
    if (db) {
      try {
        await terminate(db)
        console.log("🧹 Firestore terminated")
      } catch (error) {
        console.warn("⚠️ Error terminating Firestore:", error)
      }
    }

    // Supprimer l'app Firebase si elle existe
    if (app) {
      try {
        await deleteApp(app)
        console.log("🧹 Firebase app deleted")
      } catch (error) {
        console.warn("⚠️ Error deleting Firebase app:", error)
      }
    }

    // Nettoyer toutes les apps existantes
    const existingApps = getApps()
    for (const existingApp of existingApps) {
      try {
        await deleteApp(existingApp)
        console.log(`🧹 Cleaned up existing app: ${existingApp.name}`)
      } catch (error) {
        console.warn(`⚠️ Could not clean up app ${existingApp.name}:`, error)
      }
    }
  } catch (error) {
    console.warn("⚠️ Error during Firebase cleanup:", error)
  } finally {
    app = null
    db = null
    isEmulatorConnected = false
  }
}

// Fonction pour initialiser Firebase avec une configuration personnalisée
export const initializeFirebaseWithConfig = async (config?: any): Promise<{ app: FirebaseApp; db: Firestore }> => {
  if (typeof window === "undefined") {
    throw new Error("Firebase can only be initialized on the client side")
  }

  try {
    console.log("🚀 Starting Firebase initialization...")

    // Si une nouvelle configuration est fournie, l'utiliser
    if (config) {
      firebaseConfig = { ...firebaseConfig, ...config }
      console.log("🔧 Using custom Firebase configuration")
    }

    // Valider la configuration
    if (!validateFirebaseConfig(firebaseConfig)) {
      throw new Error("Invalid Firebase configuration. Please check your API Key, Project ID, and App ID.")
    }

    console.log("✅ Firebase configuration validated")
    console.log("📋 Project ID:", firebaseConfig.projectId)

    // Nettoyer les anciennes instances
    await cleanupFirebase()

    // Attendre un peu pour s'assurer que le nettoyage est terminé
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Créer un nom unique pour l'app
    const appName = `cnam-app-${Date.now()}`

    // Initialiser la nouvelle instance Firebase
    console.log("🔧 Initializing Firebase app...")
    app = initializeApp(firebaseConfig, appName)

    if (!app) {
      throw new Error("Failed to initialize Firebase app")
    }

    console.log("✅ Firebase app initialized:", app.name)

    // Attendre un peu avant d'initialiser Firestore
    await new Promise((resolve) => setTimeout(resolve, 200))

    // Initialiser Firestore
    console.log("🔧 Initializing Firestore...")

    try {
      db = getFirestore(app)

      if (!db) {
        throw new Error("Failed to initialize Firestore - returned null")
      }

      console.log("✅ Firestore initialized successfully")
    } catch (firestoreError) {
      console.error("❌ Firestore initialization failed:", firestoreError)
      throw new Error(
        `Firestore initialization failed: ${firestoreError instanceof Error ? firestoreError.message : "Unknown error"}`,
      )
    }

    // Connecter à l'émulateur si nécessaire (uniquement en développement)
    if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true") {
      try {
        if (!isEmulatorConnected) {
          connectFirestoreEmulator(db, "localhost", 8080)
          isEmulatorConnected = true
          console.log("🔧 Connected to Firestore emulator")
        }
      } catch (error) {
        console.log("ℹ️ Firestore emulator not available or already connected:", error)
      }
    }

    console.log("✅ Firebase initialization completed successfully")
    return { app, db }
  } catch (error) {
    console.error("❌ Firebase initialization error:", error)

    // Nettoyer en cas d'erreur
    await cleanupFirebase()

    // Créer un message d'erreur plus informatif
    let errorMessage = "Failed to initialize Firebase"

    if (error instanceof Error) {
      if (error.message.includes("API key not valid")) {
        errorMessage = "Invalid Firebase API Key. Please check your configuration."
      } else if (error.message.includes("Project ID")) {
        errorMessage = "Invalid Firebase Project ID. Please check your configuration."
      } else if (error.message.includes("App ID")) {
        errorMessage = "Invalid Firebase App ID. Please check your configuration."
      } else if (error.message.includes("Firestore")) {
        errorMessage = `Firestore service error: ${error.message}. Please ensure Firestore is enabled in your Firebase project.`
      } else {
        errorMessage = `Firebase initialization failed: ${error.message}`
      }
    }

    throw new Error(errorMessage)
  }
}

// Fonction pour obtenir l'instance Firestore (avec initialisation si nécessaire)
export const getFirestoreInstance = async (): Promise<Firestore> => {
  if (typeof window === "undefined") {
    throw new Error("Firestore can only be used on the client side")
  }

  // Si déjà initialisé et valide, retourner l'instance
  if (db && app) {
    try {
      console.log("🔍 Using existing Firestore instance")
      return db
    } catch (error) {
      console.warn("⚠️ Existing Firestore instance is invalid, reinitializing...")
      db = null
      app = null
    }
  }

  // Si une initialisation est en cours, l'attendre
  if (initializationPromise) {
    console.log("⏳ Waiting for ongoing initialization...")
    const result = await initializationPromise
    return result.db
  }

  // Démarrer une nouvelle initialisation
  console.log("🚀 Starting new Firebase initialization...")
  initializationPromise = initializeFirebaseWithConfig()

  try {
    const result = await initializationPromise
    return result.db
  } finally {
    initializationPromise = null
  }
}

// Fonction pour obtenir la configuration actuelle
export const getCurrentFirebaseConfig = () => {
  return { ...firebaseConfig }
}

// Fonction pour tester la connexion avec plus de détails
export const testFirebaseConnection = async (): Promise<boolean> => {
  try {
    console.log("🔍 Testing Firebase connection...")

    // Vérifier que nous sommes côté client
    if (typeof window === "undefined") {
      throw new Error("Firebase connection test can only be run on the client side")
    }

    // Obtenir l'instance Firestore
    const firestoreDb = await getFirestoreInstance()

    if (!firestoreDb) {
      throw new Error("Firestore instance not available")
    }

    console.log("✅ Firestore instance obtained")

    // Test simple de lecture avec gestion d'erreur améliorée
    const { collection, getDocs, query, limit } = await import("firebase/firestore")

    console.log("🔍 Testing Firestore read operation...")

    // Essayer de lire une collection de test avec timeout
    const testQuery = query(collection(firestoreDb, "test"), limit(1))

    // Ajouter un timeout pour éviter les blocages
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Connection test timeout")), 10000)
    })

    await Promise.race([getDocs(testQuery), timeoutPromise])

    console.log("✅ Firebase connection test successful")
    return true
  } catch (error) {
    console.error("❌ Firebase connection test failed:", error)

    // Log plus détaillé pour le débogage
    if (error instanceof Error) {
      console.error("Error details:", {
        message: error.message,
        name: error.name,
      })

      // Vérifier les erreurs spécifiques
      if (error.message.includes("not available")) {
        console.error("💡 Suggestion: Make sure Firestore is enabled in your Firebase project")
      } else if (error.message.includes("permission")) {
        console.error("💡 Suggestion: Check your Firestore security rules")
      } else if (error.message.includes("network")) {
        console.error("💡 Suggestion: Check your internet connection")
      } else if (error.message.includes("timeout")) {
        console.error("💡 Suggestion: Connection is taking too long, check your network")
      }
    }

    return false
  }
}

// Fonction pour réinitialiser Firebase (utile pour les changements de config)
export const resetFirebase = async (): Promise<void> => {
  try {
    console.log("🔄 Resetting Firebase...")
    await cleanupFirebase()
    initializationPromise = null
    console.log("✅ Firebase reset completed")
  } catch (error) {
    console.error("❌ Error during Firebase reset:", error)
    throw error
  }
}

// Fonction pour obtenir des informations de diagnostic
export const getFirebaseDiagnostics = () => {
  return {
    isInitialized: !!app && !!db,
    appName: app?.name || null,
    projectId: firebaseConfig.projectId,
    hasValidConfig: validateFirebaseConfig(firebaseConfig),
    isEmulatorConnected,
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  }
}

// Exports pour compatibilité
export { db, app }
export default app
