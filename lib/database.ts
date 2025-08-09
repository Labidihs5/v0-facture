"use client"

import { database as neonDb } from "./neon-database"

// Types
export interface Facture {
  id?: string | number
  nom: string
  designation: string
  nombreseance: number
  nombresemaine: number
  nombre: number
  puttc: number
  mntht: number
  mnttva: number
  mnt: number
  montantEnLettres: string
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
  ind: string
  generated: string
  dateCreation: Date
  dateModification: Date
}

export interface Parametre {
  id?: string
  cle: string
  valeur: any
  description?: string
  dateModification: Date
}

export interface Historique {
  id?: string
  action: string
  table: string
  recordId: string
  details: string
  dateAction: Date
  utilisateur?: string
}

export interface DatabaseStats {
  totalFactures: number
  facturesGenerees: number
  facturesNonGenerees: number
  montantTotal: number
  montantGenere: number
  montantNonGenere: number
  derniereFacture?: string
  derniereMiseAJour: Date
}

// Fonction pour convertir un montant en lettres
function convertirMontantEnLettres(montant: number): string {
  const unites = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"]
  const dizaines = [
    "",
    "",
    "vingt",
    "trente",
    "quarante",
    "cinquante",
    "soixante",
    "soixante-dix",
    "quatre-vingt",
    "quatre-vingt-dix",
  ]
  const teens = ["dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"]

  if (montant === 0) return "zéro dinar"

  const convertirNombre = (n: number): string => {
    if (n === 0) return ""
    if (n < 10) return unites[n]
    if (n < 20) return teens[n - 10]
    if (n < 100) {
      const d = Math.floor(n / 10)
      const u = n % 10
      if (d === 7) return "soixante-" + (u === 0 ? "dix" : teens[u])
      if (d === 9) return "quatre-vingt-" + (u === 0 ? "dix" : teens[u])
      return dizaines[d] + (u > 0 ? "-" + unites[u] : "")
    }
    if (n < 1000) {
      const c = Math.floor(n / 100)
      const reste = n % 100
      let result = c === 1 ? "cent" : unites[c] + " cent"
      if (reste > 0) result += " " + convertirNombre(reste)
      return result
    }
    return n.toString()
  }

  const partieDinars = Math.floor(montant)
  const partieMillimes = Math.round((montant - partieDinars) * 1000)

  let resultat = convertirNombre(partieDinars)

  if (partieDinars === 1) {
    resultat += " dinar"
  } else {
    resultat += " dinars"
  }

  if (partieMillimes > 0) {
    resultat += " et " + convertirNombre(partieMillimes)
    if (partieMillimes === 1) {
      resultat += " millime"
    } else {
      resultat += " millimes"
    }
  }

  return resultat
}

// Service de base de données utilisant Neon
class DatabaseService {
  private initialized = false
  private parametres: Map<string, any> = new Map()
  private historique: Historique[] = []

  async init(): Promise<void> {
    try {
      console.log("🔄 Initialisation du service de base de données Neon...")

      await neonDb.init()
      this.initialized = true

      // Initialiser les paramètres par défaut
      await this.initializeDefaultParameters()

      console.log("✅ Service de base de données Neon initialisé")
    } catch (error) {
      console.error("❌ Erreur initialisation base de données:", error)
      throw new Error(
        `Impossible d'initialiser la base de données: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.init()
    }
  }

  // Réinitialiser le service
  reset(): void {
    this.initialized = false
    this.parametres.clear()
    this.historique = []
    console.log("🔄 Service de base de données réinitialisé")
  }

  // Réinitialiser avec une nouvelle configuration
  async reinitializeWithNewConfig(): Promise<void> {
    this.reset()
    await this.init()
  }

  // Initialiser les paramètres par défaut
  private async initializeDefaultParameters(): Promise<void> {
    try {
      const defaultParams = [
        { cle: "prixUnitaireTTC", valeur: 11.5, description: "Prix unitaire TTC par défaut" },
        { cle: "bureauDefaut", valeur: "001", description: "Code bureau par défaut" },
        { cle: "tauxTVA", valeur: 0.07, description: "Taux TVA (7%)" },
        { cle: "dernierNumeroFacture", valeur: 0, description: "Dernier numéro de facture utilisé" },
      ]

      for (const param of defaultParams) {
        const existing = await this.getParametre(param.cle)
        if (existing === null) {
          await this.setParametre(param.cle, param.valeur, param.description)
        }
      }
    } catch (error) {
      console.error("Erreur initialisation paramètres:", error)
    }
  }

  // === GESTION DES FACTURES ===

  async saveFacture(facture: Facture): Promise<Facture> {
    await this.ensureInitialized()

    try {
      // S'assurer que le montant en lettres est calculé
      const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)

      // Convertir l'ID string en number si nécessaire pour Neon
      const factureData = {
        ...facture,
        montantEnLettres,
        annee: Number(facture.annee),
        annprc: Number(facture.annprc),
      }
      delete factureData.id // Neon gère l'ID automatiquement

      const savedFacture = await neonDb.saveFacture(factureData)

      if (savedFacture) {
        await this.addHistorique("CREATE", "factures", String(savedFacture.id), `Facture ${facture.numfac} créée`)

        return {
          ...savedFacture,
          id: String(savedFacture.id),
          montantEnLettres,
          dateCreation: new Date(),
          dateModification: new Date(),
        }
      }

      throw new Error("Erreur lors de la sauvegarde")
    } catch (error) {
      console.error("Erreur sauvegarde facture:", error)
      throw new Error(
        `Impossible de sauvegarder la facture: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async updateFacture(facture: Facture): Promise<Facture> {
    await this.ensureInitialized()

    if (!facture.id) {
      throw new Error("ID de facture manquant pour la mise à jour")
    }

    try {
      // S'assurer que le montant en lettres est calculé
      const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)

      const factureId = typeof facture.id === "string" ? Number.parseInt(facture.id) : facture.id
      const factureData = {
        ...facture,
        montantEnLettres,
        annee: Number(facture.annee),
        annprc: Number(facture.annprc),
      }
      delete factureData.id

      const updatedFacture = await neonDb.updateFacture(factureId, factureData)

      if (updatedFacture) {
        await this.addHistorique("UPDATE", "factures", String(factureId), `Facture ${facture.numfac} modifiée`)

        return {
          ...updatedFacture,
          id: String(updatedFacture.id),
          montantEnLettres,
          dateModification: new Date(),
        }
      }

      throw new Error("Erreur lors de la mise à jour")
    } catch (error) {
      console.error("Erreur mise à jour facture:", error)
      throw new Error(
        `Impossible de mettre à jour la facture: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async deleteFacture(id: string): Promise<void> {
    await this.ensureInitialized()

    try {
      const factureId = Number.parseInt(id)
      const success = await neonDb.deleteFacture(factureId)

      if (success) {
        await this.addHistorique("DELETE", "factures", id, `Facture ${id} supprimée`)
      } else {
        throw new Error("Erreur lors de la suppression")
      }
    } catch (error) {
      console.error("Erreur suppression facture:", error)
      throw new Error(
        `Impossible de supprimer la facture: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async getFacture(id: string): Promise<Facture | null> {
    await this.ensureInitialized()

    try {
      // Utiliser getAllFactures et filtrer par ID au lieu de getFactureById
      const allFactures = await neonDb.getAllFactures()
      const facture = allFactures.find((f: any) => String(f.id) === id)

      if (facture) {
        const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)
        return {
          ...facture,
          id: String(facture.id),
          montantEnLettres,
          dateCreation: new Date(),
          dateModification: new Date(),
        }
      }

      return null
    } catch (error) {
      console.error("Erreur récupération facture:", error)
      throw new Error(
        `Impossible de récupérer la facture: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async getAllFactures(): Promise<Facture[]> {
    await this.ensureInitialized()

    try {
      const factures = await neonDb.getAllFactures()

      return factures.map((facture) => {
        const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)
        return {
          ...facture,
          id: String(facture.id),
          montantEnLettres,
          dateCreation: new Date(),
          dateModification: new Date(),
        }
      })
    } catch (error) {
      console.error("Erreur récupération factures:", error)
      throw new Error(
        `Impossible de récupérer les factures: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async getFacturesNonGenerees(): Promise<Facture[]> {
    await this.ensureInitialized()

    try {
      // Utiliser getUnGeneratedFactures de neonDb
      const nonGeneratedFactures = await neonDb.getUnGeneratedFactures()

      return nonGeneratedFactures.map((facture) => {
        const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)
        return {
          ...facture,
          id: String(facture.id),
          montantEnLettres,
          dateCreation: new Date(),
          dateModification: new Date(),
        }
      })
    } catch (error) {
      console.error("Erreur récupération factures non générées:", error)
      return []
    }
  }

  async marquerFacturesCommeGenerees(factureIds: string[]): Promise<void> {
    await this.ensureInitialized()

    try {
      // Récupérer toutes les factures d'abord
      const allFactures = await neonDb.getAllFactures()

      // Marquer chaque facture individuellement
      for (const id of factureIds) {
        const factureId = Number.parseInt(id)
        const facture = allFactures.find((f: any) => f.id === factureId)

        if (facture) {
          const updatedFacture = {
            ...facture,
            generated: "1",
          }
          await neonDb.updateFacture(factureId, updatedFacture)
          await this.addHistorique("UPDATE", "factures", id, "Facture marquée comme générée")
        }
      }
    } catch (error) {
      console.error("Erreur marquage factures générées:", error)
      throw new Error(
        `Impossible de marquer les factures comme générées: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async searchFactures(searchTerm: string): Promise<Facture[]> {
    await this.ensureInitialized()

    try {
      // Pour Neon, on récupère toutes les factures et on filtre côté client
      const allFactures = await this.getAllFactures()

      const searchTermLower = searchTerm.toLowerCase()

      return allFactures
        .filter(
          (facture) =>
            facture.numfac.toLowerCase().includes(searchTermLower) ||
            facture.nom.toLowerCase().includes(searchTermLower) ||
            facture.numass.includes(searchTerm),
        )
        .slice(0, 20) // Limiter à 20 résultats
    } catch (error) {
      console.error("Erreur recherche factures:", error)
      return []
    }
  }

  // === GESTION DES NUMÉROS DE FACTURE ===

  async getNextFactureNumber(): Promise<string> {
    await this.ensureInitialized()

    try {
      return await neonDb.generateFactureNumber()
    } catch (error) {
      console.error("Erreur génération numéro facture:", error)
      const currentYear = new Date().getFullYear()
      return `1/${currentYear}`
    }
  }

  async reserveFactureNumber(): Promise<string> {
    await this.ensureInitialized()

    try {
      const nextNumber = await neonDb.generateFactureNumber()

      // Extract the sequential number from the format "6/2025"
      const [seqNum] = nextNumber.split("/")
      await this.setParametre("dernierNumeroFacture", Number.parseInt(seqNum))

      return nextNumber
    } catch (error) {
      console.error("Erreur réservation numéro facture:", error)
      throw new Error(
        `Impossible de réserver un numéro de facture: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  // === GESTION DES PARAMÈTRES ===

  async getParametre(cle: string): Promise<any> {
    await this.ensureInitialized()

    try {
      // Utiliser le cache local pour les paramètres
      if (this.parametres.has(cle)) {
        return this.parametres.get(cle)
      }

      // Valeurs par défaut si pas trouvé
      const defaultValues: Record<string, any> = {
        prixUnitaireTTC: 11.5,
        bureauDefaut: "001",
        tauxTVA: 0.07,
        dernierNumeroFacture: 0,
      }

      const defaultValue = defaultValues[cle] || null
      this.parametres.set(cle, defaultValue)
      return defaultValue
    } catch (error) {
      console.error("Erreur récupération paramètre:", error)
      return null
    }
  }

  async setParametre(cle: string, valeur: any, description?: string): Promise<void> {
    await this.ensureInitialized()

    try {
      // Sauvegarder dans le cache local
      this.parametres.set(cle, valeur)

      await this.addHistorique("SET_PARAM", "parametres", cle, `Paramètre ${cle} = ${valeur}`)
    } catch (error) {
      console.error("Erreur sauvegarde paramètre:", error)
      throw new Error(
        `Impossible de sauvegarder le paramètre: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  // === GESTION DE L'HISTORIQUE ===

  async addHistorique(action: string, table: string, recordId: string, details: string): Promise<void> {
    try {
      const entry: Historique = {
        id: Date.now().toString(),
        action,
        table,
        recordId,
        details,
        dateAction: new Date(),
        utilisateur: "system",
      }

      this.historique.unshift(entry)

      // Garder seulement les 1000 dernières entrées
      if (this.historique.length > 1000) {
        this.historique = this.historique.slice(0, 1000)
      }
    } catch (error) {
      console.error("Erreur ajout historique:", error)
    }
  }

  async getHistorique(limit_count = 50): Promise<Historique[]> {
    await this.ensureInitialized()

    try {
      return this.historique.slice(0, limit_count)
    } catch (error) {
      console.error("Erreur récupération historique:", error)
      return []
    }
  }

  // === STATISTIQUES ===

  async getStatistics(): Promise<DatabaseStats> {
    await this.ensureInitialized()

    try {
      const stats = await neonDb.getStats()
      const factures = await this.getAllFactures()

      const derniereFacture = factures.length > 0 ? factures[0].numfac : undefined

      return {
        totalFactures: stats.totalFactures,
        facturesGenerees: stats.facturesGenerees,
        facturesNonGenerees: stats.facturesNonGenerees,
        montantTotal: stats.totalMontant,
        montantGenere: stats.totalMontant - stats.facturesNonGenerees * 11.5, // Estimation
        montantNonGenere: stats.facturesNonGenerees * 11.5, // Estimation
        derniereFacture,
        derniereMiseAJour: new Date(),
      }
    } catch (error) {
      console.error("Erreur calcul statistiques:", error)
      return {
        totalFactures: 0,
        facturesGenerees: 0,
        facturesNonGenerees: 0,
        montantTotal: 0,
        montantGenere: 0,
        montantNonGenere: 0,
        derniereMiseAJour: new Date(),
      }
    }
  }

  // === IMPORT/EXPORT ===

  async exportData(): Promise<any> {
    await this.ensureInitialized()

    try {
      const factures = await this.getAllFactures()
      const parametres = await this.getAllParametres()
      const historique = await this.getHistorique(1000)

      return {
        factures,
        parametres,
        historique,
        exportDate: new Date().toISOString(),
        version: "1.0",
      }
    } catch (error) {
      console.error("Erreur export données:", error)
      throw new Error(
        `Impossible d'exporter les données: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  async importData(data: any): Promise<void> {
    await this.ensureInitialized()

    try {
      let importedCount = 0

      // Importer les factures
      if (data.factures && Array.isArray(data.factures)) {
        for (const facture of data.factures) {
          try {
            await this.saveFacture(facture)
            importedCount++
          } catch (error) {
            console.warn("Erreur import facture:", facture.numfac, error)
          }
        }
      }

      // Importer les paramètres
      if (data.parametres && Array.isArray(data.parametres)) {
        for (const parametre of data.parametres) {
          try {
            await this.setParametre(parametre.cle, parametre.valeur, parametre.description)
          } catch (error) {
            console.warn("Erreur import paramètre:", parametre.cle, error)
          }
        }
      }

      await this.addHistorique("IMPORT", "system", "bulk", `Import de ${importedCount} factures`)
    } catch (error) {
      console.error("Erreur import données:", error)
      throw new Error(
        `Impossible d'importer les données: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  private async getAllParametres(): Promise<Parametre[]> {
    try {
      const parametres: Parametre[] = []

      for (const [cle, valeur] of this.parametres.entries()) {
        parametres.push({
          id: cle,
          cle,
          valeur,
          description: "",
          dateModification: new Date(),
        })
      }

      return parametres
    } catch (error) {
      console.error("Erreur récupération paramètres:", error)
      return []
    }
  }

  // === NETTOYAGE ===

  async clearAllData(): Promise<void> {
    await this.ensureInitialized()

    try {
      // Réinitialiser la base Neon
      await neonDb.resetDatabase()

      // Nettoyer les caches locaux
      this.parametres.clear()
      this.historique = []

      // Réinitialiser le compteur de factures
      await this.setParametre("dernierNumeroFacture", 0)

      await this.addHistorique("CLEAR", "system", "all", "Toutes les données ont été supprimées")
    } catch (error) {
      console.error("Erreur nettoyage données:", error)
      throw new Error(
        `Impossible de nettoyer les données: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
      )
    }
  }

  // === MÉTHODES UTILITAIRES ===

  async testConnection(): Promise<boolean> {
    try {
      return await neonDb.testConnection()
    } catch (error) {
      console.error("Erreur test connexion:", error)
      return false
    }
  }

  async getFactureByNumber(numfac: string): Promise<Facture | null> {
    await this.ensureInitialized()

    try {
      const facture = await neonDb.getFactureByNumber(numfac)

      if (facture) {
        const montantEnLettres = facture.montantEnLettres || convertirMontantEnLettres(facture.mnt)
        return {
          ...facture,
          id: String(facture.id),
          montantEnLettres,
          dateCreation: new Date(),
          dateModification: new Date(),
        }
      }

      return null
    } catch (error) {
      console.error("Erreur récupération facture par numéro:", error)
      return null
    }
  }
}

// Instance singleton
export const database = new DatabaseService()

// Export par défaut
export default database
