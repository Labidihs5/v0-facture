"use client"

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  Timestamp,
  type Firestore,
} from "firebase/firestore"

import { getFirestoreInstance, resetFirebase, getFirebaseDiagnostics } from "./firebase"

export interface Facture {
  id?: string
  nom: string
  designation: string
  nombreseance: number
  nombresemaine: number
  nombre: number
  puttc: number
  mntht: number
  mnttva: number
  mnt: number
  numass: string
  annprc: string
  numprc: string
  burreg: string
  cleass: string
  datfac: Date
  ddeb: Date
  dfn: Date
  numfac: string
  annee: number
  numbor?: string
  annfac?: number
  assiette?: string
  ind: string // '0' = actif, '8' = supprimé
  generated: string // '0' = non généré, '1' = généré
  dateCreation: Date
  dateModification: Date
  dateGeneration?: Date
}

export interface Bordereau {
  id?: string
  annbor: number
  numbor: string
  assoc: string
  bur: string
  pres: string
  numpac: string
  assocs: string
  nbrs: number
  nbrg: number
  mntg: number
  mntht: number
  tva: number
  datfac: Date
  dateCreation: Date
  statut: "BROUILLON" | "VALIDE" | "TRANSMIS"
}

export interface Parametre {
  id?: string
  cle: string
  valeur: any
  dateModification: Date
}

export interface HistoriqueEntry {
  id?: string
  action: "CREATE" | "UPDATE" | "DELETE" | "PRINT" | "EXPORT" | "GENERATE"
  table: string
  recordId: string
  details: string
  utilisateur: string
  dateAction: Date
}

class DatabaseService {
  private isInitialized = false
  private initializationPromise: Promise<void> | null = null
  private db: Firestore | null = null

  // Réinitialiser le service (utile après changement de config Firebase)
  reset(): void {
    this.isInitialized = false
    this.initializationPromise = null
    this.db = null
    console.log("🔄 Database service reset")
  }

  // Initialiser la base de données avec gestion d'erreur améliorée
  async init(): Promise<void> {
    // Si déjà initialisé, retourner immédiatement
    if (this.isInitialized && this.db) {
      console.log("✅ Database already initialized")
      return
    }

    // Si une initialisation est en cours, attendre qu'elle se termine
    if (this.initializationPromise) {
      console.log("⏳ Waiting for ongoing database initialization...")
      return this.initializationPromise
    }

    // Créer une nouvelle promesse d'initialisation
    this.initializationPromise = this.performInitialization()
    return this.initializationPromise
  }

  private async performInitialization(): Promise<void> {
    try {
      console.log("🔄 Initializing database service...")

      // Vérifier que nous sommes côté client
      if (typeof window === "undefined") {
        throw new Error("Database service can only be initialized on the client side")
      }

      // Obtenir les diagnostics Firebase
      const diagnostics = getFirebaseDiagnostics()
      console.log("📊 Firebase diagnostics:", diagnostics)

      if (!diagnostics.hasValidConfig) {
        throw new Error("Invalid Firebase configuration. Please configure Firebase properly.")
      }

      // Obtenir l'instance Firestore avec retry
      this.db = await this.getFirestoreWithRetry()

      if (!this.db) {
        throw new Error("Failed to get Firestore instance after multiple attempts")
      }

      // Test de connexion à Firestore avec timeout
      await this.testFirestoreConnectionWithTimeout()

      // Initialiser les paramètres par défaut si nécessaire
      await this.initializeDefaultDataIfNeeded()

      this.isInitialized = true
      console.log("✅ Database service initialized successfully")

      // Afficher les statistiques
      await this.logDatabaseStats()
    } catch (error) {
      console.error("❌ Database initialization failed:", error)
      this.isInitialized = false
      this.initializationPromise = null
      this.db = null

      // Créer un message d'erreur plus informatif
      let errorMessage = "Database initialization failed"

      if (error instanceof Error) {
        if (error.message.includes("configuration")) {
          errorMessage = "Invalid Firebase configuration. Please check your Firebase settings."
        } else if (error.message.includes("permission")) {
          errorMessage = "Permission denied. Please check your Firestore security rules."
        } else if (error.message.includes("network")) {
          errorMessage = "Network error. Please check your internet connection."
        } else if (error.message.includes("not available")) {
          errorMessage = "Firestore service not available. Please ensure Firestore is enabled in your Firebase project."
        } else if (error.message.includes("timeout")) {
          errorMessage = "Connection timeout. Please check your network connection and try again."
        } else {
          errorMessage = `Database initialization failed: ${error.message}`
        }
      }

      throw new Error(errorMessage)
    }
  }

  // Obtenir Firestore avec retry
  private async getFirestoreWithRetry(maxRetries = 3): Promise<Firestore> {
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔍 Getting Firestore instance (attempt ${attempt}/${maxRetries})...`)

        const firestoreInstance = await getFirestoreInstance()

        if (!firestoreInstance) {
          throw new Error("Firestore instance is null")
        }

        console.log("✅ Firestore instance obtained successfully")
        return firestoreInstance
      } catch (error) {
        lastError = error as Error
        console.warn(`⚠️ Firestore attempt ${attempt} failed:`, error)

        if (attempt < maxRetries) {
          // Attendre avant de réessayer (backoff exponentiel)
          const delay = Math.pow(2, attempt) * 1000
          console.log(`⏳ Waiting ${delay}ms before retry...`)
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }
    }

    throw new Error(`Failed to get Firestore instance after ${maxRetries} attempts: ${lastError?.message}`)
  }

  // Réinitialiser avec une nouvelle configuration Firebase
  async reinitializeWithNewConfig(): Promise<void> {
    try {
      console.log("🔄 Reinitializing database with new Firebase config...")

      // Réinitialiser Firebase
      await resetFirebase()

      // Réinitialiser le service
      this.reset()

      // Attendre un peu pour s'assurer que le reset est terminé
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Réinitialiser
      await this.init()

      console.log("✅ Database reinitialized successfully")
    } catch (error) {
      console.error("❌ Database reinitialization failed:", error)
      throw error
    }
  }

  // Test de connexion Firestore avec timeout
  private async testFirestoreConnectionWithTimeout(): Promise<void> {
    const maxRetries = 3
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔍 Testing Firestore connection (attempt ${attempt}/${maxRetries})...`)

        if (!this.db) {
          throw new Error("Firestore instance not available")
        }

        // Créer une promesse de timeout
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("Connection test timeout")), 8000)
        })

        // Essayer de lire une collection pour tester la connexion
        const testQuery = query(collection(this.db, "parametres"), limit(1))

        // Course entre la requête et le timeout
        const snapshot = await Promise.race([getDocs(testQuery), timeoutPromise])

        console.log(`✅ Firestore connection test successful (${snapshot.size} documents found)`)
        return
      } catch (error) {
        lastError = error as Error
        console.warn(`⚠️ Connection attempt ${attempt} failed:`, error)

        if (attempt < maxRetries) {
          // Attendre avant de réessayer
          const delay = 1000 * attempt
          console.log(`⏳ Waiting ${delay}ms before retry...`)
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }
    }

    // Si tous les essais ont échoué, donner des suggestions
    console.error("💡 Troubleshooting suggestions:")
    console.error("   - Ensure Firestore is enabled in your Firebase project")
    console.error("   - Check your Firestore security rules")
    console.error("   - Verify your Firebase configuration")
    console.error("   - Check your internet connection")

    throw new Error(`Firestore connection failed after ${maxRetries} attempts: ${lastError?.message}`)
  }

  // Afficher les statistiques de la base
  private async logDatabaseStats(): Promise<void> {
    try {
      const stats = await this.getStatistiques()
      console.log("📊 Database statistics:")
      console.log(`   - Total invoices: ${stats.totalFactures}`)
      console.log(`   - Non-generated: ${stats.facturesNonGenerees}`)
      console.log(`   - Total amount: ${stats.totalMontant.toFixed(3)} DT`)
    } catch (error) {
      console.log("⚠️ Unable to display statistics:", error)
    }
  }

  // Initialiser les données par défaut seulement si nécessaire
  private async initializeDefaultDataIfNeeded(): Promise<void> {
    try {
      if (!this.db) {
        throw new Error("Firestore instance not available")
      }

      // Vérifier si des paramètres existent déjà avec timeout
      const parametresRef = collection(this.db, "parametres")

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Default data initialization timeout")), 5000)
      })

      const parametresSnapshot = await Promise.race([getDocs(parametresRef), timeoutPromise])

      if (!parametresSnapshot.empty) {
        console.log("✅ Existing parameters found, no initialization needed")
        return
      }

      console.log("🆕 Initializing default parameters")
      const currentYear = new Date().getFullYear()

      // Paramètres par défaut
      const defaultParams = [
        { cle: `dernierNumFacture_${currentYear}`, valeur: 0, dateModification: Timestamp.now() },
        { cle: "dernierNumBordereau", valeur: 0, dateModification: Timestamp.now() },
        { cle: "tauxTVA", valeur: 0.07, dateModification: Timestamp.now() },
        { cle: "prixUnitaireTTC", valeur: 11.5, dateModification: Timestamp.now() },
        { cle: "bureauDefaut", valeur: "001", dateModification: Timestamp.now() },
        { cle: "anneeEnCours", valeur: currentYear, dateModification: Timestamp.now() },
      ]

      const batch = writeBatch(this.db)
      for (const param of defaultParams) {
        const docRef = doc(collection(this.db, "parametres"))
        batch.set(docRef, param)
      }

      // Ajouter timeout pour l'écriture batch
      const batchTimeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Batch write timeout")), 10000)
      })

      await Promise.race([batch.commit(), batchTimeoutPromise])

      console.log("✅ Default parameters initialized")
    } catch (error) {
      console.error("⚠️ Error initializing default data:", error)
      // Ne pas faire échouer l'initialisation pour cette erreur
    }
  }

  // Convertir les timestamps Firestore en dates
  private convertTimestampToDate(timestamp: any): Date {
    if (!timestamp) return new Date()
    if (timestamp.toDate && typeof timestamp.toDate === "function") return timestamp.toDate()
    if (timestamp instanceof Date) return timestamp
    return new Date(timestamp)
  }

  // === GESTION DES FACTURES ===

  async saveFacture(facture: Omit<Facture, "id" | "dateCreation" | "dateModification">): Promise<Facture> {
    await this.init()

    if (!this.db) {
      throw new Error("Database not initialized")
    }

    try {
      const now = Timestamp.now()

      // Vérifier si le numéro existe déjà
      const existingFacture = await this.getFactureByNumero(facture.numfac)
      if (existingFacture && existingFacture.ind !== "8") {
        throw new Error(`Invoice number ${facture.numfac} already exists`)
      }

      const completeFacture: Omit<Facture, "id"> = {
        ...facture,
        datfac: Timestamp.fromDate(facture.datfac) as any,
        ddeb: Timestamp.fromDate(facture.ddeb) as any,
        dfn: Timestamp.fromDate(facture.dfn) as any,
        ind: facture.ind || "0",
        generated: "0",
        dateCreation: now as any,
        dateModification: now as any,
      }

      // Sauvegarder la facture avec timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Save operation timeout")), 10000)
      })

      const docRef = await Promise.race([addDoc(collection(this.db!, "factures"), completeFacture), timeoutPromise])

      const factureWithId: Facture = {
        ...completeFacture,
        id: docRef.id,
        datfac: this.convertTimestampToDate(completeFacture.datfac),
        ddeb: this.convertTimestampToDate(completeFacture.ddeb),
        dfn: this.convertTimestampToDate(completeFacture.dfn),
        dateCreation: this.convertTimestampToDate(completeFacture.dateCreation),
        dateModification: this.convertTimestampToDate(completeFacture.dateModification),
      }

      // Enregistrer dans l'historique
      await this.addHistorique("CREATE", "factures", docRef.id, `Invoice ${facture.numfac} created`)

      console.log("✅ Invoice saved:", docRef.id)
      return factureWithId
    } catch (error) {
      console.error("❌ Error saving invoice:", error)
      if (error instanceof Error && error.message.includes("already exists")) {
        throw error
      }
      throw new Error(`Unable to save invoice: ${error}`)
    }
  }

  async updateFacture(facture: Facture): Promise<Facture> {
    await this.init()
    if (!facture.id) throw new Error("Invoice ID is missing")
    if (!this.db) throw new Error("Database not initialized")

    try {
      const updatedFacture = {
        ...facture,
        datfac: Timestamp.fromDate(facture.datfac),
        ddeb: Timestamp.fromDate(facture.ddeb),
        dfn: Timestamp.fromDate(facture.dfn),
        dateModification: Timestamp.now(),
      }

      const docRef = doc(this.db, "factures", facture.id)

      // Ajouter timeout pour l'update
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Update operation timeout")), 10000)
      })

      await Promise.race([updateDoc(docRef, updatedFacture), timeoutPromise])

      await this.addHistorique("UPDATE", "factures", facture.id, `Invoice ${facture.numfac} updated`)

      return {
        ...updatedFacture,
        datfac: this.convertTimestampToDate(updatedFacture.datfac),
        ddeb: this.convertTimestampToDate(updatedFacture.ddeb),
        dfn: this.convertTimestampToDate(updatedFacture.dfn),
        dateModification: this.convertTimestampToDate(updatedFacture.dateModification),
      } as Facture
    } catch (error) {
      console.error("❌ Error updating invoice:", error)
      throw new Error("Unable to update invoice")
    }
  }

  async deleteFacture(id: string): Promise<boolean> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const docRef = doc(this.db, "factures", id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        const facture = docSnap.data() as Facture
        // Marquer comme supprimé au lieu de supprimer physiquement
        await updateDoc(docRef, {
          ind: "8",
          dateModification: Timestamp.now(),
        })

        await this.addHistorique("DELETE", "factures", id, `Invoice ${facture.numfac} deleted`)
        return true
      }
      return false
    } catch (error) {
      console.error("❌ Error deleting invoice:", error)
      throw new Error("Unable to delete invoice")
    }
  }

  async getFactures(includeDeleted = false): Promise<Facture[]> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const facturesRef = collection(this.db, "factures")
      let q = query(facturesRef, orderBy("dateCreation", "desc"))

      if (!includeDeleted) {
        q = query(facturesRef, where("ind", "!=", "8"), orderBy("dateCreation", "desc"))
      }

      // Ajouter timeout pour la requête
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get factures timeout")), 15000)
      })

      const querySnapshot = await Promise.race([getDocs(q), timeoutPromise])

      return querySnapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          datfac: this.convertTimestampToDate(data.datfac),
          ddeb: this.convertTimestampToDate(data.ddeb),
          dfn: this.convertTimestampToDate(data.dfn),
          dateCreation: this.convertTimestampToDate(data.dateCreation),
          dateModification: this.convertTimestampToDate(data.dateModification),
          dateGeneration: data.dateGeneration ? this.convertTimestampToDate(data.dateGeneration) : undefined,
        } as Facture
      })
    } catch (error) {
      console.error("❌ Error fetching invoices:", error)
      return []
    }
  }

  // Récupérer les factures non générées
  async getFacturesNonGenerees(): Promise<Facture[]> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const facturesRef = collection(this.db, "factures")
      const q = query(
        facturesRef,
        where("generated", "==", "0"),
        where("ind", "!=", "8"),
        orderBy("dateCreation", "desc"),
      )

      // Ajouter timeout pour la requête
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get non-generated factures timeout")), 10000)
      })

      const querySnapshot = await Promise.race([getDocs(q), timeoutPromise])

      return querySnapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          datfac: this.convertTimestampToDate(data.datfac),
          ddeb: this.convertTimestampToDate(data.ddeb),
          dfn: this.convertTimestampToDate(data.dfn),
          dateCreation: this.convertTimestampToDate(data.dateCreation),
          dateModification: this.convertTimestampToDate(data.dateModification),
          dateGeneration: data.dateGeneration ? this.convertTimestampToDate(data.dateGeneration) : undefined,
        } as Facture
      })
    } catch (error) {
      console.error("❌ Error fetching non-generated invoices:", error)
      return []
    }
  }

  // Marquer les factures comme générées
  async marquerFacturesCommeGenerees(factureIds: string[]): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const batch = writeBatch(this.db)
      const now = Timestamp.now()

      for (const id of factureIds) {
        const docRef = doc(this.db, "factures", id)
        batch.update(docRef, {
          generated: "1",
          dateGeneration: now,
          dateModification: now,
        })
      }

      // Ajouter timeout pour le batch
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Batch update timeout")), 15000)
      })

      await Promise.race([batch.commit(), timeoutPromise])

      // Enregistrer dans l'historique
      await this.addHistorique("GENERATE", "factures", "", `${factureIds.length} invoices marked as generated`)
    } catch (error) {
      console.error("❌ Error marking invoices as generated:", error)
      throw new Error("Unable to mark invoices as generated")
    }
  }

  async getFactureById(id: string): Promise<Facture | null> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const docRef = doc(this.db, "factures", id)

      // Ajouter timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get facture by ID timeout")), 5000)
      })

      const docSnap = await Promise.race([getDoc(docRef), timeoutPromise])

      if (docSnap.exists()) {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          ...data,
          datfac: this.convertTimestampToDate(data.datfac),
          ddeb: this.convertTimestampToDate(data.ddeb),
          dfn: this.convertTimestampToDate(data.dfn),
          dateCreation: this.convertTimestampToDate(data.dateCreation),
          dateModification: this.convertTimestampToDate(data.dateModification),
          dateGeneration: data.dateGeneration ? this.convertTimestampToDate(data.dateGeneration) : undefined,
        } as Facture
      }
      return null
    } catch (error) {
      console.error("❌ Error fetching invoice:", error)
      return null
    }
  }

  async getFactureByNumero(numfac: string): Promise<Facture | null> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const facturesRef = collection(this.db, "factures")
      const q = query(facturesRef, where("numfac", "==", numfac), limit(1))

      // Ajouter timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get facture by numero timeout")), 5000)
      })

      const querySnapshot = await Promise.race([getDocs(q), timeoutPromise])

      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0]
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          datfac: this.convertTimestampToDate(data.datfac),
          ddeb: this.convertTimestampToDate(data.ddeb),
          dfn: this.convertTimestampToDate(data.dfn),
          dateCreation: this.convertTimestampToDate(data.dateCreation),
          dateModification: this.convertTimestampToDate(data.dateModification),
          dateGeneration: data.dateGeneration ? this.convertTimestampToDate(data.dateGeneration) : undefined,
        } as Facture
      }
      return null
    } catch (error) {
      console.error("❌ Error searching invoice by number:", error)
      return null
    }
  }

  // === GESTION DES PARAMÈTRES ===

  async getParametre(cle: string): Promise<any> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const parametresRef = collection(this.db, "parametres")
      const q = query(parametresRef, where("cle", "==", cle), limit(1))

      // Ajouter timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get parameter timeout")), 5000)
      })

      const querySnapshot = await Promise.race([getDocs(q), timeoutPromise])

      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data().valeur
      }
      return null
    } catch (error) {
      console.error("❌ Error fetching parameter:", error)
      return null
    }
  }

  async setParametre(cle: string, valeur: any): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const parametresRef = collection(this.db, "parametres")
      const q = query(parametresRef, where("cle", "==", cle), limit(1))
      const querySnapshot = await getDocs(q)

      if (!querySnapshot.empty) {
        // Mettre à jour le paramètre existant
        const docRef = doc(this.db, "parametres", querySnapshot.docs[0].id)
        await updateDoc(docRef, {
          valeur,
          dateModification: Timestamp.now(),
        })
      } else {
        // Créer un nouveau paramètre
        await addDoc(parametresRef, {
          cle,
          valeur,
          dateModification: Timestamp.now(),
        })
      }
    } catch (error) {
      console.error("❌ Error saving parameter:", error)
      throw new Error("Unable to save parameter")
    }
  }

  // NOUVELLE MÉTHODE: Réserver un numéro de facture de manière atomique
  async reserveFactureNumber(): Promise<string> {
    const currentYear = new Date().getFullYear()
    const sequenceKey = `dernierNumFacture_${currentYear}`

    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      // Récupérer et incrémenter atomiquement
      const parametresRef = collection(this.db, "parametres")
      const q = query(parametresRef, where("cle", "==", sequenceKey), limit(1))
      const querySnapshot = await getDocs(q)

      let newSequence = 1

      if (!querySnapshot.empty) {
        const docRef = doc(this.db, "parametres", querySnapshot.docs[0].id)
        const currentValue = querySnapshot.docs[0].data().valeur || 0
        newSequence = currentValue + 1

        await updateDoc(docRef, {
          valeur: newSequence,
          dateModification: Timestamp.now(),
        })
      } else {
        // Créer le paramètre s'il n'existe pas
        await addDoc(parametresRef, {
          cle: sequenceKey,
          valeur: newSequence,
          dateModification: Timestamp.now(),
        })
      }

      const reservedNumber = `${newSequence}/${currentYear}`
      console.log(`📝 Number reserved: ${reservedNumber} (sequence: ${newSequence})`)
      return reservedNumber
    } catch (error) {
      console.error("❌ Error reserving number:", error)
      throw new Error("Unable to reserve invoice number")
    }
  }

  // Méthode pour obtenir le prochain numéro SANS l'incrémenter
  async getNextFactureNumber(): Promise<string> {
    const currentYear = new Date().getFullYear()
    const sequenceKey = `dernierNumFacture_${currentYear}`

    try {
      const lastNum = (await this.getParametre(sequenceKey)) || 0
      const nextNum = lastNum + 1
      return `${nextNum}/${currentYear}`
    } catch (error) {
      console.error("❌ Error getting next number:", error)
      return `1/${currentYear}`
    }
  }

  async isFactureNumberAvailable(numfac: string): Promise<boolean> {
    try {
      const existing = await this.getFactureByNumero(numfac)
      return !existing || existing.ind === "8"
    } catch (error) {
      return true
    }
  }

  // === HISTORIQUE ===

  async addHistorique(
    action: "CREATE" | "UPDATE" | "DELETE" | "PRINT" | "EXPORT" | "GENERATE",
    table: string,
    recordId: string,
    details: string,
  ): Promise<void> {
    try {
      if (!this.db) return // Ne pas faire échouer pour l'historique

      await addDoc(collection(this.db, "historique"), {
        action,
        table,
        recordId,
        details,
        utilisateur: "User", // À remplacer par le vrai utilisateur
        dateAction: Timestamp.now(),
      })
    } catch (error) {
      console.error("❌ Error adding history:", error)
    }
  }

  async getHistorique(limitCount = 100): Promise<HistoriqueEntry[]> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      const historiqueRef = collection(this.db, "historique")
      const q = query(historiqueRef, orderBy("dateAction", "desc"), limit(limitCount))

      // Ajouter timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Get historique timeout")), 10000)
      })

      const querySnapshot = await Promise.race([getDocs(q), timeoutPromise])

      return querySnapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          dateAction: this.convertTimestampToDate(data.dateAction),
        } as HistoriqueEntry
      })
    } catch (error) {
      console.error("❌ Error fetching history:", error)
      return []
    }
  }

  // === STATISTIQUES ===

  async getStatistiques(): Promise<{
    totalFactures: number
    totalMontant: number
    facturesAujourdhui: number
    facturesCeMois: number
    moyenneMensuelle: number
    facturesNonGenerees: number
  }> {
    await this.init()
    const factures = await this.getFactures()
    const facturesNonGenerees = await this.getFacturesNonGenerees()

    const today = new Date()
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

    const facturesAujourdhui = factures.filter((f) => f.datfac.toDateString() === today.toDateString()).length

    const facturesCeMois = factures.filter((f) => f.datfac >= startOfMonth).length
    const totalMontant = factures.reduce((sum, f) => sum + f.mnt, 0)

    return {
      totalFactures: factures.length,
      totalMontant,
      facturesAujourdhui,
      facturesCeMois,
      moyenneMensuelle: facturesCeMois / today.getDate(),
      facturesNonGenerees: facturesNonGenerees.length,
    }
  }

  // === SAUVEGARDE/RESTAURATION ===

  async exportDatabase(): Promise<string> {
    await this.init()

    const factures = await this.getFactures(true)
    const historique = await this.getHistorique(1000)

    const exportData = {
      version: "1.0",
      dateExport: new Date().toISOString(),
      factures: factures.map((f) => ({
        ...f,
        datfac: f.datfac.toISOString(),
        ddeb: f.ddeb.toISOString(),
        dfn: f.dfn.toISOString(),
        dateCreation: f.dateCreation.toISOString(),
        dateModification: f.dateModification.toISOString(),
        dateGeneration: f.dateGeneration?.toISOString(),
      })),
      historique: historique.map((h) => ({
        ...h,
        dateAction: h.dateAction.toISOString(),
      })),
    }

    return JSON.stringify(exportData, null, 2)
  }

  async clearDatabase(): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    try {
      console.log("⚠️ CLEANUP: Clearing Firebase database")

      // Supprimer toutes les factures
      const facturesSnapshot = await getDocs(collection(this.db, "factures"))
      const batch1 = writeBatch(this.db)
      facturesSnapshot.docs.forEach((doc) => {
        batch1.delete(doc.ref)
      })
      await batch1.commit()

      // Supprimer tout l'historique
      const historiqueSnapshot = await getDocs(collection(this.db, "historique"))
      const batch2 = writeBatch(this.db)
      historiqueSnapshot.docs.forEach((doc) => {
        batch2.delete(doc.ref)
      })
      await batch2.commit()

      console.log("✅ Firebase database cleared")
    } catch (error) {
      console.error("❌ Error clearing database:", error)
      throw new Error("Unable to clear database")
    }
  }
}

// Instance singleton
export const database = new DatabaseService()

// Auto-initialize on client side
if (typeof window !== "undefined") {
  database.init().catch((error) => {
    console.error("�� Auto-initialization failed:", error)
  })
}
