"use client"

export interface NeonConfig {
  databaseUrl: string
  isConfigured: boolean
  lastUpdated: Date
}

export class ConfigManager {

  private static readonly CONFIG_FILE = "/neon.config.json" // dans /public

  // Charger la configuration depuis le fichier JSON
  static async loadConfig(): Promise<NeonConfig | null> {
  try {
    const res = await fetch(this.CONFIG_FILE, { cache: "no-store" }) // éviter le cache navigateur
    if (!res.ok) {
      console.error("❌ Impossible de charger le fichier config:", res.statusText)
      return null
    }

    const raw = await res.json()

    const db = raw?.database

    if (
      !db ||
      typeof db.url !== "string" ||
      typeof db.configured !== "boolean" ||
      typeof db.lastUpdated !== "string"
    ) {
      console.error("❌ Fichier de configuration invalide ou incomplet")
      return null
    }

    const config: NeonConfig = {
      databaseUrl: db.url,
      isConfigured: db.configured,
      lastUpdated: new Date(db.lastUpdated),
    }
    console.log("loadconfig : "+config.databaseUrl);
    return config

  } catch (error) {
    console.error("❌ Erreur lecture fichier de configuration:", error)
    return null
  }
}


  // Vérifie la validité de la configuration
  static isConfigValid(config: NeonConfig | null): boolean {
    return (
      !!config &&
      config.isConfigured &&
      typeof config.databaseUrl === "string" &&
      config.databaseUrl.startsWith("postgresql://")
    )
  }
}
