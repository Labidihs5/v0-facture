"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Database, TestTube, Save, Loader2, CheckCircle, XCircle, AlertTriangle, Eye, EyeOff, FileText } from 'lucide-react'
import { useToast } from "@/hooks/use-toast"
import { ConfigManager, type NeonConfig } from "@/lib/config"
import { database } from "@/lib/neon-database"

interface NeonConfigProps {
  onConfigurationComplete?: () => void
}

export function NeonConfig({ onConfigurationComplete }: NeonConfigProps) {
  const { toast } = useToast()
  const [config, setConfig] = useState<Omit<NeonConfig, "isConfigured" | "lastUpdated">>({
    databaseUrl: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "success" | "error">("idle")
  const [connectionError, setConnectionError] = useState<string>("")
  const [isSaving, setIsSaving] = useState(false)
  const [isConfigured, setIsConfigured] = useState(false)
  const [configFileContent, setConfigFileContent] = useState<string>("")

  // Charger la configuration existante
  useEffect(() => {
    try {
      const stored = ConfigManager.loadConfig()
      if (stored && ConfigManager.isConfigValid(stored)) {
        setConfig({ databaseUrl: stored.databaseUrl })
        setIsConfigured(true)
        setConnectionStatus("success")
        
        // Charger le contenu du fichier de configuration
        const fileContent = ConfigManager.getConfigFileContent()
        if (fileContent) {
          setConfigFileContent(fileContent)
        }
      }
    } catch (error) {
      console.error("Erreur chargement configuration:", error)
    }
  }, [])

  const handleInputChange = (value: string) => {
    setConfig({ databaseUrl: value })
    setConnectionStatus("idle")
    setConnectionError("")
  }

  const validateUrl = (url: string): boolean => {
    if (!url || url.trim() === "") return false
    
    // Vérifier le format PostgreSQL
    const postgresqlRegex = /^postgresql:\/\/[^:]+:[^@]+@[^\/]+\/[^?]+(\?.*)?$/
    return postgresqlRegex.test(url.trim())
  }

  const testConnection = async () => {
    if (!config.databaseUrl || !validateUrl(config.databaseUrl)) {
      toast({
        title: "URL invalide",
        description: "Veuillez saisir une URL PostgreSQL valide",
        variant: "destructive",
      })
      return
    }

    setIsTestingConnection(true)
    setConnectionStatus("idle")
    setConnectionError("")

    try {
      console.log("🔍 Test de connexion Neon Database...")

      // Sauvegarder temporairement la config pour le test
      ConfigManager.saveConfig(config)

      // Tester la connexion avec la nouvelle configuration
      const isConnected = await database.testConnection()

      if (isConnected) {
        setConnectionStatus("success")
        toast({
          title: "Connexion réussie",
          description: "La connexion à Neon Database a été établie avec succès",
        })
        console.log("✅ Test de connexion réussi")
      } else {
        setConnectionStatus("error")
        setConnectionError("Impossible de se connecter à la base de données")
        toast({
          title: "Échec de connexion",
          description: "Impossible de se connecter à Neon Database. Vérifiez l'URL et vos paramètres.",
          variant: "destructive",
        })
        console.log("❌ Test de connexion échoué")
      }
    } catch (error) {
      console.error("Erreur test connexion:", error)
      const errorMessage = error instanceof Error ? error.message : "Erreur inconnue"
      setConnectionStatus("error")
      setConnectionError(errorMessage)
      toast({
        title: "Erreur de connexion",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsTestingConnection(false)
    }
  }

  const saveConfiguration = async () => {
    if (connectionStatus !== "success") {
      toast({
        title: "Test requis",
        description: "Veuillez d'abord tester la connexion avec succès",
        variant: "destructive",
      })
      return
    }

    if (!validateUrl(config.databaseUrl)) {
      toast({
        title: "URL invalide",
        description: "L'URL de la base de données n'est pas valide",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)

    try {
      console.log("💾 Sauvegarde de la configuration...")

      // Sauvegarder la configuration
      ConfigManager.saveConfig(config)

      // Mettre à jour le contenu du fichier de configuration
      const fileContent = ConfigManager.getConfigFileContent()
      if (fileContent) {
        setConfigFileContent(fileContent)
      }

      setIsConfigured(true)

      toast({
        title: "Configuration sauvegardée",
        description: "La configuration Neon Database a été sauvegardée avec succès",
      })

      console.log("✅ Configuration sauvegardée")

      // Notifier la configuration terminée après un délai
      setTimeout(() => {
        onConfigurationComplete?.()
      }, 1500)
    } catch (error) {
      console.error("Erreur sauvegarde configuration:", error)
      toast({
        title: "Erreur de sauvegarde",
        description: "Impossible de sauvegarder la configuration",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const resetConfiguration = () => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer la configuration ?")) {
      return
    }

    setConfig({ databaseUrl: "" })
    setConnectionStatus("idle")
    setConnectionError("")
    setIsConfigured(false)
    setConfigFileContent("")
    
    ConfigManager.clearConfig()

    toast({
      title: "Configuration réinitialisée",
      description: "La configuration a été supprimée",
    })
  }

  const isUrlValid = validateUrl(config.databaseUrl)
  const canTest = config.databaseUrl.trim() !== "" && isUrlValid && !isTestingConnection
  const canSave = connectionStatus === "success" && !isSaving

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Configuration Neon Database
            </CardTitle>
            {isConfigured && (
              <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="h-3 w-3 mr-1" />
                Configuré
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Informations */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Neon Database:</strong> Saisissez l'URL de connexion à votre base de données Neon PostgreSQL.
              <br />
              <strong>Format:</strong> postgresql://username:password@hostname/database?sslmode=require
            </AlertDescription>
          </Alert>

          {/* Formulaire de configuration */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="database-url">URL de la base de données *</Label>
              <div className="relative">
                <Input
                  id="database-url"
                  type={showPassword ? "text" : "password"}
                  placeholder="postgresql://username:password@hostname/database?sslmode=require"
                  value={config.databaseUrl}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className={`pr-10 ${!isUrlValid && config.databaseUrl ? "border-red-300" : ""}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {!isUrlValid && config.databaseUrl && (
                <p className="text-sm text-red-600">Format d'URL invalide</p>
              )}
            </div>

            {/* État de la connexion */}
            {connectionStatus !== "idle" && (
              <div className={`flex items-start gap-2 p-3 rounded-lg border ${
                connectionStatus === "success" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
              }`}>
                {connectionStatus === "success" ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                    <div>
                      <span className="text-green-600 font-medium">Connexion réussie</span>
                      <p className="text-green-600 text-sm">La base de données est accessible</p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-red-600 mt-0.5" />
                    <div>
                      <span className="text-red-600 font-medium">Échec de connexion</span>
                      {connectionError && (
                        <p className="text-red-600 text-sm mt-1">{connectionError}</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Boutons d'action */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={testConnection}
                disabled={!canTest}
                variant="outline"
                className="flex-1 bg-transparent"
              >
                {isTestingConnection ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <TestTube className="h-4 w-4 mr-2" />
                )}
                Tester la connexion
              </Button>

              <Button
                onClick={saveConfiguration}
                disabled={!canSave}
                className="flex-1"
              >
                {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Sauvegarder
              </Button>
            </div>

            {isConfigured && (
              <>
                <Separator />
                <Button onClick={resetConfiguration} variant="destructive" className="w-full">
                  Réinitialiser la configuration
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Fichier de configuration */}
      {configFileContent && (
        <Card className="bg-gray-50 border-gray-200">
          <CardHeader>
            <CardTitle className="text-gray-800 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Fichier de configuration (neon.config.json)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              value={configFileContent}
              readOnly
              className="font-mono text-xs bg-white"
              rows={12}
            />
            <p className="text-xs text-gray-600 mt-2">
              Ce fichier de configuration est généré automatiquement et contient les paramètres de connexion.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Guide d'aide */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">Guide de configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-blue-700">
          <div>
            <h4 className="font-medium mb-2">1. Créer un compte Neon</h4>
            <p className="text-sm">Rendez-vous sur <strong>neon.tech</strong> et créez un compte gratuit</p>
          </div>
          <div>
            <h4 className="font-medium mb-2">2. Créer une base de données</h4>
            <p className="text-sm">Créez un nouveau projet et une base de données PostgreSQL</p>
          </div>
          <div>
            <h4 className="font-medium mb-2">3. Récupérer l'URL de connexion</h4>
            <p className="text-sm">Copiez l'URL de connexion depuis le dashboard Neon (onglet "Connection Details")</p>
          </div>
          <div>
            <h4 className="font-medium mb-2">4. Format attendu</h4>
            <code className="text-xs bg-blue-100 px-2 py-1 rounded block mt-1">
              postgresql://neondb_owner:password@ep-example-123456.region.aws.neon.tech/database?sslmode=require
            </code>
          </div>
          <div>
            <h4 className="font-medium mb-2">5. Paramètres SSL</h4>
            <p className="text-sm">Assurez-vous que l'URL contient <code>?sslmode=require</code> pour une connexion sécurisée</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
