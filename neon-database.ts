"use client"

import { neon } from "@neondatabase/serverless"

export interface Facture {
  id?: number
  numfac: string
  datfac: Date
  nom: string
  numass: string
  cleass: string
  burreg: string
  annee: number
  annprc: number
  numprc: string
  ddeb: Date
  dfn: Date
  designation: string
  nombreseance: number
  nombresemaine: number
  nombre: number
  puttc: number
  mntht: number
  mnttva: number
  mnt: number
  generated: string
}

export interface DatabaseStats {
  totalFactures: number
  totalMontant: number
  facturesGenerees: number
  facturesNonGenerees: number
}

class NeonDatabase {
  private sql: any = null
  private isInitialized = false
  private initPromise: Promise<void> | null = null

  async init(): Promise<void> {
    if (this.isInitialized) return
    if (this.initPromise) return this.initPromise

    this.initPromise = this._init()
    return this.initPromise
  }

  private async _init(): Promise<void> {
    try {
      console.log("🔄 Initialisation de Neon Database...")

      // Récupérer la configuration depuis localStorage
      const config = this.getStoredConfig()
      if (!config?.databaseUrl) {
        throw new Error("Configuration Neon Database manquante. Veuillez configurer la connexion.")
      }

      // Initialiser la connexion
      this.sql = neon(config.databaseUrl)

      // Tester la connexion
      await this.sql`SELECT 1 as test`
      console.log("✅ Connexion Neon Database établie")

      // Créer les tables si nécessaire
      await this.createTables()

      this.isInitialized = true
      console.log("✅ Neon Database initialisée avec succès")
    } catch (error) {
      console.error("❌ Erreur initialisation Neon Database:", error)
      this.isInitialized = false
      this.initPromise = null
      throw error
    }
  }

  private getStoredConfig() {
    try {
      const stored = localStorage.getItem("neon-config")
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  }

  private async createTables(): Promise<void> {
    try {
      console.log("📋 Création/vérification des tables...")

      // Créer la table factures avec toutes les colonnes nécessaires
      await this.sql`
      CREATE TABLE IF NOT EXISTS factures (
        id SERIAL PRIMARY KEY,
        numfac VARCHAR(50) UNIQUE NOT NULL,
        datfac DATE NOT NULL DEFAULT CURRENT_DATE,
        nom VARCHAR(255) NOT NULL,
        numass VARCHAR(20) DEFAULT '',
        cleass VARCHAR(10) DEFAULT '',
        burreg VARCHAR(10) DEFAULT '',
        annee INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
        annprc INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
        numprc VARCHAR(20) DEFAULT '',
        ddeb DATE DEFAULT CURRENT_DATE,
        dfn DATE DEFAULT CURRENT_DATE,
        designation TEXT DEFAULT '',
        nombreseance INTEGER DEFAULT 0,
        nombresemaine INTEGER DEFAULT 0,
        nombre INTEGER DEFAULT 0,
        puttc DECIMAL(10,3) DEFAULT 11.500,
        mntht DECIMAL(10,3) DEFAULT 0,
        mnttva DECIMAL(10,3) DEFAULT 0,
        mnt DECIMAL(10,3) DEFAULT 0,
        generated VARCHAR(1) DEFAULT '0',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

      // Vérifier et ajouter les colonnes manquantes si nécessaire
      await this.addMissingColumns()

      console.log("✅ Tables créées/vérifiées avec succès")
    } catch (error) {
      console.error("❌ Erreur création tables:", error)
      throw error
    }
  }

  private async addMissingColumns(): Promise<void> {
    try {
      // Liste des colonnes à vérifier
      const columnsToCheck = [
        { name: "created_at", type: "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" },
        { name: "updated_at", type: "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" },
      ]

      for (const column of columnsToCheck) {
        try {
          await this.sql`
          ALTER TABLE factures 
          ADD COLUMN IF NOT EXISTS ${this.sql(column.name)} ${this.sql.unsafe(column.type)}
        `
        } catch (error) {
          // Ignorer les erreurs de colonnes déjà existantes
          console.log(`Colonne ${column.name} déjà existante ou erreur ignorée`)
        }
      }
    } catch (error) {
      console.error("Erreur ajout colonnes:", error)
    }
  }

  async getAllFactures(): Promise<Facture[]> {
    try {
      await this.init()

      const result = await this.sql`
      SELECT 
        id, numfac, datfac, nom, numass, cleass, burreg, 
        annee, annprc, numprc, ddeb, dfn, designation,
        nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, generated
      FROM factures 
      ORDER BY datfac DESC, id DESC
    `

      return result.map((row: any) => ({
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
      }))
    } catch (error) {
      console.error("Erreur récupération factures:", error)
      throw error
    }
  }

  async getFactureByNumber(numfac: string): Promise<Facture | null> {
    try {
      await this.init()

      const result = await this.sql`
      SELECT 
        id, numfac, datfac, nom, numass, cleass, burreg, 
        annee, annprc, numprc, ddeb, dfn, designation,
        nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, generated
      FROM factures 
      WHERE numfac = ${numfac}
      LIMIT 1
    `

      if (result.length === 0) return null

      const row = result[0]
      return {
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
      }
    } catch (error) {
      console.error("Erreur récupération facture:", error)
      return null
    }
  }

  async getFactureById(id: number): Promise<Facture | null> {
    try {
      await this.init()

      const result = await this.sql`
      SELECT 
        id, numfac, datfac, nom, numass, cleass, burreg, 
        annee, annprc, numprc, ddeb, dfn, designation,
        nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, generated
      FROM factures 
      WHERE id = ${id}
      LIMIT 1
    `

      if (result.length === 0) return null

      const row = result[0]
      return {
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
      }
    } catch (error) {
      console.error("Erreur récupération facture par ID:", error)
      return null
    }
  }

  async saveFacture(facture: Omit<Facture, "id">): Promise<Facture | null> {
    try {
      await this.init()

      const result = await this.sql`
      INSERT INTO factures (
        numfac, datfac, nom, numass, cleass, burreg, annee, annprc, numprc,
        ddeb, dfn, designation, nombreseance, nombresemaine, nombre,
        puttc, mntht, mnttva, mnt, generated
      ) VALUES (
        ${facture.numfac}, ${facture.datfac}, ${facture.nom}, ${facture.numass}, 
        ${facture.cleass}, ${facture.burreg}, ${facture.annee}, ${facture.annprc}, 
        ${facture.numprc}, ${facture.ddeb}, ${facture.dfn}, ${facture.designation},
        ${facture.nombreseance}, ${facture.nombresemaine}, ${facture.nombre},
        ${facture.puttc}, ${facture.mntht}, ${facture.mnttva}, ${facture.mnt}, 
        ${facture.generated}
      )
      RETURNING *
    `

      if (result.length > 0) {
        const row = result[0]
        return {
          ...row,
          datfac: new Date(row.datfac),
          ddeb: new Date(row.ddeb),
          dfn: new Date(row.dfn),
          puttc: Number(row.puttc),
          mntht: Number(row.mntht),
          mnttva: Number(row.mnttva),
          mnt: Number(row.mnt),
        }
      }

      return null
    } catch (error) {
      console.error("Erreur sauvegarde facture:", error)
      throw error
    }
  }

  async updateFacture(id: number, facture: Omit<Facture, "id">): Promise<Facture | null> {
    try {
      await this.init()

      const result = await this.sql`
      UPDATE factures SET
        numfac = ${facture.numfac},
        datfac = ${facture.datfac},
        nom = ${facture.nom},
        numass = ${facture.numass},
        cleass = ${facture.cleass},
        burreg = ${facture.burreg},
        annee = ${facture.annee},
        annprc = ${facture.annprc},
        numprc = ${facture.numprc},
        ddeb = ${facture.ddeb},
        dfn = ${facture.dfn},
        designation = ${facture.designation},
        nombreseance = ${facture.nombreseance},
        nombresemaine = ${facture.nombresemaine},
        nombre = ${facture.nombre},
        puttc = ${facture.puttc},
        mntht = ${facture.mntht},
        mnttva = ${facture.mnttva},
        mnt = ${facture.mnt},
        generated = ${facture.generated},
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING *
    `

      if (result.length > 0) {
        const row = result[0]
        return {
          ...row,
          datfac: new Date(row.datfac),
          ddeb: new Date(row.ddeb),
          dfn: new Date(row.dfn),
          puttc: Number(row.puttc),
          mntht: Number(row.mntht),
          mnttva: Number(row.mnttva),
          mnt: Number(row.mnt),
        }
      }

      return null
    } catch (error) {
      console.error("Erreur mise à jour facture:", error)
      throw error
    }
  }

  async deleteFacture(id: number): Promise<boolean> {
    try {
      await this.init()

      const result = await this.sql`
      DELETE FROM factures WHERE id = ${id}
    `

      return result.count > 0
    } catch (error) {
      console.error("Erreur suppression facture:", error)
      return false
    }
  }

  async getStats(): Promise<DatabaseStats> {
    try {
      await this.init()

      const result = await this.sql`
      SELECT 
        COUNT(*) as total_factures,
        COALESCE(SUM(mnt), 0) as total_montant,
        COUNT(CASE WHEN generated = '1' THEN 1 END) as factures_generees,
        COUNT(CASE WHEN generated = '0' THEN 1 END) as factures_non_generees
      FROM factures
    `

      const stats = result[0]
      return {
        totalFactures: Number(stats.total_factures),
        totalMontant: Number(stats.total_montant),
        facturesGenerees: Number(stats.factures_generees),
        facturesNonGenerees: Number(stats.factures_non_generees),
      }
    } catch (error) {
      console.error("Erreur récupération statistiques:", error)
      return {
        totalFactures: 0,
        totalMontant: 0,
        facturesGenerees: 0,
        facturesNonGenerees: 0,
      }
    }
  }

  async generateFactureNumber(): Promise<string> {
    try {
      await this.init()

      const currentYear = new Date().getFullYear()
      const result = await this.sql`
      SELECT COUNT(*) as count 
      FROM factures 
      WHERE EXTRACT(YEAR FROM datfac) = ${currentYear}
    `

      const count = Number(result[0].count) + 1
      return `FAC-${currentYear}-${count.toString().padStart(3, "0")}`
    } catch (error) {
      console.error("Erreur génération numéro facture:", error)
      const currentYear = new Date().getFullYear()
      return `FAC-${currentYear}-001`
    }
  }

  async markAsGenerated(factureIds: number[]): Promise<boolean> {
    try {
      await this.init()

      await this.sql`
      UPDATE factures 
      SET generated = '1', updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY(${factureIds})
    `

      return true
    } catch (error) {
      console.error("Erreur marquage factures générées:", error)
      return false
    }
  }

  async getUnGeneratedFactures(): Promise<Facture[]> {
    try {
      await this.init()

      const result = await this.sql`
      SELECT 
        id, numfac, datfac, nom, numass, cleass, burreg, 
        annee, annprc, numprc, ddeb, dfn, designation,
        nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, generated
      FROM factures 
      WHERE generated = '0'
      ORDER BY datfac DESC, id DESC
    `

      return result.map((row: any) => ({
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
      }))
    } catch (error) {
      console.error("Erreur récupération factures non générées:", error)
      throw error
    }
  }

  // Méthodes utilitaires pour les tests et la configuration
  async testConnection(): Promise<boolean> {
    try {
      await this.init()
      await this.sql`SELECT 1 as test`
      return true
    } catch {
      return false
    }
  }

  async resetDatabase(): Promise<void> {
    try {
      await this.init()
      await this.sql`DROP TABLE IF EXISTS factures CASCADE`
      await this.createTables()
      console.log("✅ Base de données réinitialisée")
    } catch (error) {
      console.error("❌ Erreur réinitialisation base:", error)
      throw error
    }
  }

  async exportData(): Promise<Facture[]> {
    return this.getAllFactures()
  }
}

export const database = new NeonDatabase()
