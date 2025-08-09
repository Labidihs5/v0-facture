"use client"

import { neon } from "@neondatabase/serverless"
import { ConfigManager } from "./config"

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
  montantEnLettres: string
  generated: string
  lotNumber?: number
  lotGenerated?: boolean
}

export interface Lot {
  id?: number
  lotNumber: number
  dateCreation: Date
  dateGeneration?: Date
  nombreFactures: number
  montantTotal: number
  statut: "BROUILLON" | "GENERE" | "TRANSMIS"
  factures: Facture[]
}

export interface DatabaseStats {
  totalFactures: number
  totalMontant: number
  facturesGenerees: number
  facturesNonGenerees: number
  totalLots: number
  lotsGeneres: number
  dernierLot?: number
}

const convertirEnLettres = (montant: number): string => {
  if (montant === 0) return "zéro"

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

  const convertirNombre = (n: number): string => {
    if (n === 0) return ""
    if (n < 10) return unites[n]
    if (n < 20) return teens[n - 10]
    if (n < 100) {
      const d = Math.floor(n / 10)
      const u = n % 10
      if (d === 7 || d === 9) {
        return dizaines[d - 1] + "-" + teens[u]
      }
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

  const entier = Math.floor(montant)
  const millimes = Math.round((montant - entier) * 1000)

  let resultat = ""
  if (entier > 0) {
    resultat += convertirNombre(entier) + " dinar" + (entier > 1 ? "s" : "")
  }
  if (millimes > 0) {
    if (resultat) resultat += " et "
    resultat += convertirNombre(millimes) + " millime" + (millimes > 1 ? "s" : "")
  }

  return resultat || "zéro"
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

      // Récupérer la configuration depuis le ConfigManager
     const config = await ConfigManager.loadConfig()
if (!config) {
  throw new Error("Configuration Neon Database manquante ou invalide. Veuillez configurer la connexion.")
}
console.log("config.databaseUrl: "+config.databaseUrl)
      // Initialiser la connexion
      this.sql = neon(config.databaseUrl)

      // Tester la connexion avec timeout
      const testPromise = this.sql`SELECT 1 as test`
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Timeout de connexion")), 10000)
      })

      await Promise.race([testPromise, timeoutPromise])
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

  private async createTables(): Promise<void> {
    try {
      console.log("📋 Création/vérification des tables...")

      // Créer la table des lots
      await this.sql`
        CREATE TABLE IF NOT EXISTS lots (
          id SERIAL PRIMARY KEY,
          lot_number INTEGER UNIQUE NOT NULL,
          date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          date_generation TIMESTAMP,
          nombre_factures INTEGER DEFAULT 0,
          montant_total DECIMAL(10,3) DEFAULT 0,
          statut VARCHAR(20) DEFAULT 'BROUILLON',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `

      // Créer la table factures avec la colonne lot_number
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
          montantEnLettres TEXT DEFAULT '',
          generated VARCHAR(1) DEFAULT '0',
          lot_number INTEGER,
          lot_generated BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (lot_number) REFERENCES lots(lot_number)
        )
      `

      // Créer la table historique avec support des lots
      await this.sql`
        CREATE TABLE IF NOT EXISTS historique (
          id SERIAL PRIMARY KEY,
          action VARCHAR(50) NOT NULL,
          table_name VARCHAR(50) NOT NULL,
          record_id VARCHAR(50),
          lot_number INTEGER,
          details TEXT,
          utilisateur VARCHAR(100) DEFAULT 'system',
          date_action TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `

      // Vérifier et ajouter les colonnes manquantes
      await this.addMissingColumns()

      console.log("✅ Tables créées/vérifiées avec succès")
    } catch (error) {
      console.error("❌ Erreur création tables:", error)
      throw error
    }
  }

  private async addMissingColumns(): Promise<void> {
    try {
      // Ajouter les colonnes de lot si elles n'existent pas
      const columnsToCheck = [
        { table: "factures", name: "lot_number", type: "INTEGER" },
        { table: "factures", name: "lot_generated", type: "BOOLEAN DEFAULT FALSE" },
        { table: "factures", name: "montantEnLettres", type: "TEXT DEFAULT ''" },
        { table: "historique", name: "lot_number", type: "INTEGER" },
      ]

      for (const column of columnsToCheck) {
        try {
          await this.sql`
            ALTER TABLE ${this.sql(column.table)} 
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

  // === GESTION DES LOTS ===

  async getNextLotNumber(): Promise<number> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT COALESCE(MAX(lot_number), 0) + 1 as next_lot
        FROM lots
      `

      return result[0].next_lot
    } catch (error) {
      console.error("Erreur génération numéro de lot:", error)
      return 1
    }
  }

  async createLot(factures: Facture[]): Promise<Lot> {
    try {
      await this.init()

      const lotNumber = await this.getNextLotNumber()
      const montantTotal = factures.reduce((sum, f) => sum + f.mnt, 0)

      // Créer le lot
      const lotResult = await this.sql`
        INSERT INTO lots (lot_number, nombre_factures, montant_total, statut)
        VALUES (${lotNumber}, ${factures.length}, ${montantTotal}, 'BROUILLON')
        RETURNING *
      `

      const lot = lotResult[0]

      // Assigner les factures au lot
      for (const facture of factures) {
        if (facture.id) {
          await this.sql`
            UPDATE factures 
            SET lot_number = ${lotNumber}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${facture.id}
          `
        }
      }

      // Ajouter à l'historique
      await this.addHistorique("CREATE_LOT", "lots", String(lot.id), lotNumber, `Lot ${lotNumber} créé avec ${factures.length} factures`)

      return {
        id: lot.id,
        lotNumber: lot.lot_number,
        dateCreation: new Date(lot.date_creation),
        nombreFactures: lot.nombre_factures,
        montantTotal: Number(lot.montant_total),
        statut: lot.statut,
        factures: factures,
      }
    } catch (error) {
      console.error("Erreur création lot:", error)
      throw error
    }
  }

  // Ajouter une méthode pour obtenir ou créer le lot actuel
  async getOrCreateCurrentLot(): Promise<number> {
    try {
      await this.init()

      // Chercher un lot en brouillon (non généré)
      const existingLot = await this.sql`
        SELECT lot_number 
        FROM lots 
        WHERE statut = 'BROUILLON' 
        ORDER BY lot_number DESC 
        LIMIT 1
      `

      if (existingLot.length > 0) {
        return existingLot[0].lot_number
      }

      // Créer un nouveau lot si aucun lot en brouillon n'existe
      const nextLotNumber = await this.getNextLotNumber()
      
      await this.sql`
        INSERT INTO lots (lot_number, nombre_factures, montant_total, statut)
        VALUES (${nextLotNumber}, 0, 0, 'BROUILLON')
      `

      await this.addHistorique("CREATE_LOT", "lots", "", nextLotNumber, `Lot ${nextLotNumber} créé automatiquement`)

      return nextLotNumber
    } catch (error) {
      console.error("Erreur création lot automatique:", error)
      throw error
    }
  }

  // Modifier la méthode saveFacture pour assigner automatiquement au lot courant
  async saveFacture(facture: Omit<Facture, "id">): Promise<Facture | null> {
  try {
    await this.init()

    // Vérification d'unicité
    const existingFacture = await this.sql`
      SELECT id, numfac FROM factures 
      WHERE numass = ${facture.numass} 
        AND cleass = ${facture.cleass}
        AND numprc = ${facture.numprc}
        AND annee = ${facture.annee}
        AND burreg = ${facture.burreg}
        AND ddeb = ${facture.ddeb}
        AND nombreseance = ${facture.nombreseance}
        AND nombresemaine = ${facture.nombresemaine}
      LIMIT 1
    `

    if (existingFacture.length > 0) {
      throw new Error(`Une facture existe déjà avec ces critères (Facture: ${existingFacture[0].numfac}). Vérifiez le N° Assuré Social, Clé, N° PEC, Année, Bureau Régional, Date Début, Nb Séances et Nb Semaines.`)
    }

    // Obtenir ou créer le lot courant
    const currentLotNumber = await this.getOrCreateCurrentLot()

    // Calculer le montant en lettres
    const montantEnLettres = convertirEnLettres(facture.mnt)

    const result = await this.sql`
      INSERT INTO factures (
        numfac, datfac, nom, numass, cleass, burreg, annee, annprc, numprc,
        ddeb, dfn, designation, nombreseance, nombresemaine, nombre,
        puttc, mntht, mnttva, mnt, montantEnLettres, generated, lot_number
      ) VALUES (
        ${facture.numfac}, ${facture.datfac}, ${facture.nom}, ${facture.numass}, 
        ${facture.cleass}, ${facture.burreg}, ${facture.annee}, ${facture.annprc}, 
        ${facture.numprc}, ${facture.ddeb}, ${facture.dfn}, ${facture.designation},
        ${facture.nombreseance}, ${facture.nombresemaine}, ${facture.nombre},
        ${facture.puttc}, ${facture.mntht}, ${facture.mnttva}, ${facture.mnt}, 
        ${montantEnLettres}, ${facture.generated}, ${currentLotNumber}
      )
      RETURNING *
    `

    if (result.length > 0) {
      const row = result[0]
      
      // Mettre à jour les statistiques du lot
      await this.updateLotStats(currentLotNumber)

      const savedFacture = {
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
        montantEnLettres: row.montantEnLettres,
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
      }

      // Ajouter à l'historique
      await this.addHistorique("CREATE", "factures", String(row.id), currentLotNumber, `Facture ${facture.numfac} créée et assignée au lot ${currentLotNumber}`)

      return savedFacture
    }

    return null
  } catch (error) {
    console.error("Erreur sauvegarde facture:", error)
    throw error
  }
}

  // Nouvelle méthode pour mettre à jour les statistiques d'un lot
  async updateLotStats(lotNumber: number): Promise<void> {
    try {
      const stats = await this.sql`
        SELECT 
          COUNT(*) as nombre_factures,
          COALESCE(SUM(mnt), 0) as montant_total
        FROM factures 
        WHERE lot_number = ${lotNumber}
      `

      if (stats.length > 0) {
        await this.sql`
          UPDATE lots 
          SET 
            nombre_factures = ${Number(stats[0].nombre_factures)},
            montant_total = ${Number(stats[0].montant_total)},
            updated_at = CURRENT_TIMESTAMP
          WHERE lot_number = ${lotNumber}
        `
      }
    } catch (error) {
      console.error("Erreur mise à jour statistiques lot:", error)
    }
  }

  // Modifier la méthode generateLot pour créer un nouveau lot après génération
  async generateLot(lotNumber: number): Promise<boolean> {
    try {
      await this.init()

      // Marquer le lot comme généré
      await this.sql`
        UPDATE lots 
        SET statut = 'GENERE', date_generation = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE lot_number = ${lotNumber}
      `

      // Marquer toutes les factures du lot comme générées
      await this.sql`
        UPDATE factures 
        SET generated = '1', lot_generated = TRUE, updated_at = CURRENT_TIMESTAMP
        WHERE lot_number = ${lotNumber}
      `

      // Créer automatiquement un nouveau lot pour les prochaines factures
      await this.getOrCreateCurrentLot()

      // Ajouter à l'historique
      await this.addHistorique("GENERATE_LOT", "lots", "", lotNumber, `Lot ${lotNumber} généré et nouveau lot créé`)

      return true
    } catch (error) {
      console.error("Erreur génération lot:", error)
      return false
    }
  }

  async getAllLots(): Promise<Lot[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          l.*,
          COALESCE(COUNT(f.id), 0) as factures_count,
          COALESCE(SUM(f.mnt), 0) as montant_reel
        FROM lots l
        LEFT JOIN factures f ON l.lot_number = f.lot_number
        GROUP BY l.id, l.lot_number, l.date_creation, l.date_generation, l.nombre_factures, l.montant_total, l.statut
        ORDER BY l.lot_number DESC
      `

      const lots: Lot[] = []

      for (const row of result) {
        // Récupérer les factures du lot
        const factures = await this.getFacturesByLot(row.lot_number)

        lots.push({
          id: row.id,
          lotNumber: row.lot_number,
          dateCreation: new Date(row.date_creation),
          dateGeneration: row.date_generation ? new Date(row.date_generation) : undefined,
          nombreFactures: Number(row.factures_count),
          montantTotal: Number(row.montant_reel),
          statut: row.statut,
          factures: factures,
        })
      }

      return lots
    } catch (error) {
      console.error("Erreur récupération lots:", error)
      return []
    }
  }

  async getFacturesByLot(lotNumber: number): Promise<Facture[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          id, numfac, datfac, nom, numass, cleass, burreg, 
          annee, annprc, numprc, ddeb, dfn, designation,
          nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, 
          montantEnLettres, generated, lot_number, lot_generated
        FROM factures 
        WHERE lot_number = ${lotNumber}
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
        montantEnLettres: row.montantEnLettres || convertirEnLettres(Number(row.mnt)),
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
      }))
    } catch (error) {
      console.error("Erreur récupération factures par lot:", error)
      return []
    }
  }

  // Nouvelle méthode pour obtenir le lot courant (en brouillon)
  async getCurrentLot(): Promise<Lot | null> {
    try {
      await this.init()

      const result = await this.sql`
         SELECT 
          l.*,
          COALESCE(COUNT(f.id), 0) as factures_count,
          COALESCE(SUM(f.mnt), 0) as montant_reel
        FROM lots l
        LEFT JOIN factures f ON l.lot_number = f.lot_number
        GROUP BY l.id, l.lot_number, l.date_creation, l.date_generation, l.nombre_factures, l.montant_total, l.statut
        ORDER BY l.lot_number DESC
        LIMIT 1
      `

      if (result.length === 0) return null

      const row = result[0]
      const factures = await this.getFacturesByLot(row.lot_number)

      return {
        id: row.id,
        lotNumber: row.lot_number,
        dateCreation: new Date(row.date_creation),
        dateGeneration: row.date_generation ? new Date(row.date_generation) : undefined,
        nombreFactures: Number(row.factures_count),
        montantTotal: Number(row.montant_reel),
        statut: row.statut,
        factures: factures,
      }
    } catch (error) {
      console.error("Erreur récupération lot courant:", error)
      return null
    }
  }

  // === GESTION DES FACTURES (mise à jour) ===

  async getAllFactures(): Promise<Facture[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          id, numfac, datfac, nom, numass, cleass, burreg, 
          annee, annprc, numprc, ddeb, dfn, designation,
          nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, 
          montantEnLettres, generated, lot_number, lot_generated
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
        montantEnLettres: row.montantEnLettres || convertirEnLettres(Number(row.mnt)),
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
      }))
    } catch (error) {
      console.error("Erreur récupération factures:", error)
      throw error
    }
  }

  // Modifier getUnGeneratedFactures pour ne retourner que les factures du lot courant
  async getUnGeneratedFactures(): Promise<Facture[]> {
    try {
      await this.init()

      // Obtenir le lot courant
      const currentLot = await this.getCurrentLot()
      if (!currentLot) return []

      const result = await this.sql`
        SELECT 
          id, numfac, datfac, nom, numass, cleass, burreg, 
          annee, annprc, numprc, ddeb, dfn, designation,
          nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, 
          montantEnLettres, generated, lot_number, lot_generated
        FROM factures 
        WHERE lot_number = ${currentLot.lotNumber} AND generated = '0'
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
        montantEnLettres: row.montantEnLettres || convertirEnLettres(Number(row.mnt)),
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
      }))
    } catch (error) {
      console.error("Erreur récupération factures non générées:", error)
      return []
    }
  }

  // Ajouter une nouvelle méthode pour recycler un lot généré
  async recycleLot(lotNumber: number): Promise<boolean> {
    try {
      await this.init()

      // Marquer le lot comme brouillon
      await this.sql`
        UPDATE lots 
        SET statut = 'BROUILLON', date_generation = NULL, updated_at = CURRENT_TIMESTAMP
        WHERE lot_number = ${lotNumber}
      `

      // Marquer toutes les factures du lot comme non générées
      await this.sql`
        UPDATE factures 
        SET generated = '0', lot_generated = FALSE, updated_at = CURRENT_TIMESTAMP
        WHERE lot_number = ${lotNumber}
      `

      // Ajouter à l'historique
      await this.addHistorique("RECYCLE_LOT", "lots", "", lotNumber, `Lot ${lotNumber} recyclé - factures remises en brouillon`)

      return true
    } catch (error) {
      console.error("Erreur recyclage lot:", error)
      return false
    }
  }

  // Modifier la méthode updateFacture pour recycler le lot si nécessaire
  async updateFacture(id: number, facture: Omit<Facture, "id">): Promise<Facture | null> {
  try {
    await this.init()

    // Récupérer l'ancienne facture pour vérifier le lot
    const oldFacture = await this.sql`
      SELECT lot_number, lot_generated FROM factures WHERE id = ${id}
    `

    // Vérification d'unicité (exclure la facture actuelle)
    const existingFacture = await this.sql`
      SELECT id, numfac FROM factures 
      WHERE numass = ${facture.numass} 
        AND cleass = ${facture.cleass}
        AND numprc = ${facture.numprc}
        AND annee = ${facture.annee}
        AND burreg = ${facture.burreg}
        AND ddeb = ${facture.ddeb}
        AND nombreseance = ${facture.nombreseance}
        AND nombresemaine = ${facture.nombresemaine}
        AND id != ${id}
      LIMIT 1
    `

    if (existingFacture.length > 0) {
      throw new Error(`Une facture existe déjà avec ces critères (Facture: ${existingFacture[0].numfac}). Vérifiez le N° Assuré Social, Clé, N° PEC, Année, Bureau Régional, Date Début, Nb Séances et Nb Semaines.`)
    }

    // Calculer le montant en lettres
    const montantEnLettres = convertirEnLettres(facture.mnt)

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
        montantEnLettres = ${montantEnLettres},
        generated = ${facture.generated},
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING *
    `

    if (result.length > 0) {
      const row = result[0]
      
      // Si la facture était dans un lot généré, recycler tout le lot
      if (oldFacture.length > 0 && oldFacture[0].lot_number && oldFacture[0].lot_generated) {
        console.log(`🔄 Recyclage du lot ${oldFacture[0].lot_number} suite à modification de facture`)
        await this.recycleLot(oldFacture[0].lot_number)
        
        // Mettre à jour les statistiques du lot
        await this.updateLotStats(oldFacture[0].lot_number)
      }

      const updatedFacture = {
        ...row,
        datfac: new Date(row.datfac),
        ddeb: new Date(row.ddeb),
        dfn: new Date(row.dfn),
        puttc: Number(row.puttc),
        mntht: Number(row.mntht),
        mnttva: Number(row.mnttva),
        mnt: Number(row.mnt),
        montantEnLettres: row.montantEnLettres,
        lotNumber: row.lot_number,
        lotGenerated: false, // Forcé à false après recyclage
      }

      // Ajouter à l'historique
      await this.addHistorique("UPDATE", "factures", String(id), row.lot_number, `Facture ${facture.numfac} modifiée - lot recyclé si nécessaire`)

      return updatedFacture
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

      // Récupérer les infos de la facture avant suppression
      const factureInfo = await this.sql`
        SELECT numfac, lot_number FROM factures WHERE id = ${id}
      `

      const result = await this.sql`
        DELETE FROM factures WHERE id = ${id}
      `

      if (result.count > 0 && factureInfo.length > 0) {
        // Ajouter à l'historique
        await this.addHistorique("DELETE", "factures", String(id), factureInfo[0].lot_number, `Facture ${factureInfo[0].numfac} supprimée`)
        return true
      }

      return false
    } catch (error) {
      console.error("Erreur suppression facture:", error)
      return false
    }
  }

  // === STATISTIQUES (mise à jour) ===

  async getStats(): Promise<DatabaseStats> {
    try {
      await this.init()

      const factureStats = await this.sql`
        SELECT 
          COUNT(*) as total_factures,
          COALESCE(SUM(mnt), 0) as total_montant,
          COUNT(CASE WHEN generated = '1' THEN 1 END) as factures_generees,
          COUNT(CASE WHEN generated = '0' THEN 1 END) as factures_non_generees
        FROM factures
      `

      const lotStats = await this.sql`
        SELECT 
          COUNT(*) as total_lots,
          COUNT(CASE WHEN statut = 'GENERE' THEN 1 END) as lots_generes,
          MAX(lot_number) as dernier_lot
        FROM lots
      `

      const factureData = factureStats[0]
      const lotData = lotStats[0]

      return {
        totalFactures: Number(factureData.total_factures),
        totalMontant: Number(factureData.total_montant),
        facturesGenerees: Number(factureData.factures_generees),
        facturesNonGenerees: Number(factureData.factures_non_generees),
        totalLots: Number(lotData.total_lots),
        lotsGeneres: Number(lotData.lots_generes),
        dernierLot: lotData.dernier_lot ? Number(lotData.dernier_lot) : undefined,
      }
    } catch (error) {
      console.error("Erreur récupération statistiques:", error)
      return {
        totalFactures: 0,
        totalMontant: 0,
        facturesGenerees: 0,
        facturesNonGenerees: 0,
        totalLots: 0,
        lotsGeneres: 0,
      }
    }
  }

  // === STATISTIQUES AVANCÉES ===

  async getStatsByYear(): Promise<any[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          EXTRACT(YEAR FROM datfac) as annee,
          COUNT(*) as total_factures,
          COALESCE(SUM(mnt), 0) as total_montant,
          COUNT(CASE WHEN generated = '1' THEN 1 END) as factures_generees,
          COUNT(CASE WHEN generated = '0' THEN 1 END) as factures_non_generees,
          COALESCE(AVG(mnt), 0) as montant_moyen
        FROM factures
        GROUP BY EXTRACT(YEAR FROM datfac)
        ORDER BY annee DESC
      `

      return result.map((row: any) => ({
        annee: Number(row.annee),
        totalFactures: Number(row.total_factures),
        totalMontant: Number(row.total_montant),
        facturesGenerees: Number(row.factures_generees),
        facturesNonGenerees: Number(row.factures_non_generees),
        montantMoyen: Number(row.montant_moyen),
      }))
    } catch (error) {
      console.error("Erreur récupération statistiques par année:", error)
      return []
    }
  }

  async getStatsByMonth(year?: number): Promise<any[]> {
    try {
      await this.init()

      const currentYear = year || new Date().getFullYear()

      const result = await this.sql`
        SELECT 
          EXTRACT(MONTH FROM datfac) as mois,
          EXTRACT(MONTH FROM datfac)||'-'||TO_CHAR(datfac, 'FMMonth') as nom_mois,
          COUNT(*) as total_factures,
          COALESCE(SUM(mnt), 0) as total_montant,
          COUNT(CASE WHEN generated = '1' THEN 1 END) as factures_generees,
          COUNT(CASE WHEN generated = '0' THEN 1 END) as factures_non_generees,
          COALESCE(AVG(mnt), 0) as montant_moyen
        FROM factures
        WHERE EXTRACT(YEAR FROM datfac) = ${currentYear}
        GROUP BY EXTRACT(MONTH FROM datfac), EXTRACT(MONTH FROM datfac)||'-'||TO_CHAR(datfac, 'FMMonth')
        ORDER BY mois
      `

      return result.map((row: any) => ({
        mois: Number(row.mois),
        nomMois: row.nom_mois.trim(),
        totalFactures: Number(row.total_factures),
        totalMontant: Number(row.total_montant),
        facturesGenerees: Number(row.factures_generees),
        facturesNonGenerees: Number(row.factures_non_generees),
        montantMoyen: Number(row.montant_moyen),
      }))
    } catch (error) {
      console.error("Erreur récupération statistiques par mois:", error)
      return []
    }
  }

  async getStatsByLot(): Promise<any[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          l.lot_number,
          l.statut,
          l.date_creation,
          l.date_generation,
          COUNT(f.id) as total_factures,
          COALESCE(SUM(f.mnt), 0) as total_montant,
          COUNT(CASE WHEN f.generated = '1' THEN 1 END) as factures_generees,
          COUNT(CASE WHEN f.generated = '0' THEN 1 END) as factures_non_generees,
          COALESCE(AVG(f.mnt), 0) as montant_moyen
        FROM lots l
        LEFT JOIN factures f ON l.lot_number = f.lot_number
        GROUP BY l.lot_number, l.statut, l.date_creation, l.date_generation
        ORDER BY l.lot_number DESC
      `

      return result.map((row: any) => ({
        lotNumber: Number(row.lot_number),
        statut: row.statut,
        dateCreation: new Date(row.date_creation),
        dateGeneration: row.date_generation ? new Date(row.date_generation) : null,
        totalFactures: Number(row.total_factures),
        totalMontant: Number(row.total_montant),
        facturesGenerees: Number(row.factures_generees),
        facturesNonGenerees: Number(row.factures_non_generees),
        montantMoyen: Number(row.montant_moyen),
      }))
    } catch (error) {
      console.error("Erreur récupération statistiques par lot:", error)
      return []
    }
  }

  async getAvailableYears(): Promise<number[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT DISTINCT EXTRACT(YEAR FROM datfac) as annee
        FROM factures
        ORDER BY annee DESC
      `

      return result.map((row: any) => Number(row.annee))
    } catch (error) {
      console.error("Erreur récupération années disponibles:", error)
      return [new Date().getFullYear()]
    }
  }

  // === HISTORIQUE (mise à jour) ===

  async addHistorique(action: string, table: string, recordId: string, lotNumber: number | null, details: string): Promise<void> {
    try {
      await this.sql`
        INSERT INTO historique (action, table_name, record_id, lot_number, details, utilisateur)
        VALUES (${action}, ${table}, ${recordId}, ${lotNumber}, ${details}, 'system')
      `
    } catch (error) {
      console.error("Erreur ajout historique:", error)
    }
  }

  async getHistorique(limit = 100): Promise<any[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT *
        FROM historique
        ORDER BY date_action DESC
        LIMIT ${limit}
      `

      return result.map((row: any) => ({
        ...row,
        dateAction: new Date(row.date_action),
      }))
    } catch (error) {
      console.error("Erreur récupération historique:", error)
      return []
    }
  }

  // === MÉTHODES UTILITAIRES ===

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
      return `${count}/${currentYear}`
    } catch (error) {
      console.error("Erreur génération numéro facture:", error)
      const currentYear = new Date().getFullYear()
      return `1/${currentYear}`
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      // Utiliser la configuration actuelle pour tester
      const config = ConfigManager.loadConfig()
      if (!config || !ConfigManager.isConfigValid(config)) {
        return false
      }

      const testSql = neon(config.databaseUrl)
      
      // Test avec timeout
      const testPromise = testSql`SELECT 1 as test`
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Timeout")), 5000)
      })

      await Promise.race([testPromise, timeoutPromise])
      return true
    } catch (error) {
      console.error("Erreur test connexion:", error)
      return false
    }
  }

  async resetDatabase(): Promise<void> {
    try {
      await this.init()
      
      // Supprimer les tables dans l'ordre inverse des dépendances
      await this.sql`DROP TABLE IF EXISTS historique CASCADE`
      await this.sql`DROP TABLE IF EXISTS factures CASCADE`
      await this.sql`DROP TABLE IF EXISTS lots CASCADE`
      
      // Recréer les tables
      await this.createTables()
      
      console.log("✅ Base de données réinitialisée")
    } catch (error) {
      console.error("❌ Erreur réinitialisation base:", error)
      throw error
    }
  }

  async exportData(): Promise<any> {
    const factures = await this.getAllFactures()
    const lots = await this.getAllLots()
    const historique = await this.getHistorique(1000)

    return {
      factures,
      lots,
      historique,
      exportDate: new Date().toISOString(),
      version: "2.0.0",
    }
  }

  // Méthodes de compatibilité
  async getFactureByNumber(numfac: string): Promise<Facture | null> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          id, numfac, datfac, nom, numass, cleass, burreg, 
          annee, annprc, numprc, ddeb, dfn, designation,
          nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, 
          montantEnLettres, generated, lot_number, lot_generated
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
        montantEnLettres: row.montantEnLettres || convertirEnLettres(Number(row.mnt)),
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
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
          nombreseance, nombresemaine, nombre, puttc, mntht, mnttva, mnt, 
          montantEnLettres, generated, lot_number, lot_generated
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
        montantEnLettres: row.montantEnLettres || convertirEnLettres(Number(row.mnt)),
        lotNumber: row.lot_number,
        lotGenerated: row.lot_generated,
      }
    } catch (error) {
      console.error("Erreur récupération facture par ID:", error)
      return null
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

  async getAllLotNumbers(): Promise<number[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT DISTINCT lot_number 
        FROM factures 
        WHERE lot_number IS NOT NULL 
        ORDER BY lot_number DESC
      `

      return result.map((row: any) => row.lot_number)
    } catch (error) {
      console.error("Erreur récupération numéros de lots:", error)
      return []
    }
  }

  // Ajouter une méthode pour obtenir tous les lots (générés et non générés)
  async getAllLotsWithDetails(): Promise<Lot[]> {
    try {
      await this.init()

      const result = await this.sql`
        SELECT 
          l.*,
          COUNT(f.id) as factures_count,
          COALESCE(SUM(f.mnt), 0) as montant_reel
        FROM lots l
        LEFT JOIN factures f ON l.lot_number = f.lot_number
        GROUP BY l.id, l.lot_number, l.date_creation, l.date_generation, l.nombre_factures, l.montant_total, l.statut
        ORDER BY l.lot_number DESC
      `

      const lots: Lot[] = []

      for (const row of result) {
        // Récupérer les factures du lot
        const factures = await this.getFacturesByLot(row.lot_number)

        lots.push({
          id: row.id,
          lotNumber: row.lot_number,
          dateCreation: new Date(row.date_creation),
          dateGeneration: row.date_generation ? new Date(row.date_generation) : undefined,
          nombreFactures: Number(row.factures_count),
          montantTotal: Number(row.montant_reel),
          statut: row.statut,
          factures: factures,
        })
      }

      return lots
    } catch (error) {
      console.error("Erreur récupération lots avec détails:", error)
      return []
    }
  }
}

export const database = new NeonDatabase()
