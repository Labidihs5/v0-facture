"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Settings,
  Database,
  TestTube,
  Save,
  RotateCcw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { initializeFirebaseWithConfig, getCurrentFirebaseConfig, testFirebaseConnection } from "@/lib/firebase"
import { database } from "@/lib/database"

interface FirebaseConfigData {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

interface FirebaseConfigProps {
  onConfigurationComplete?: () => void
}

export function FirebaseConfig({ onConfigurationComplete }: FirebaseConfigProps) {
  const { toast } = useToast()
  const [config, setConfig] = useState<FirebaseConfigData>({
    
  apiKey: "AIzaSyCq_xfROglk2WDA9ajkqO-IrZD9M2vdUaM",
  authDomain: "prjcnam.firebaseapp.com",
  projectId: "prjcnam",
  storageBucket: "prjcnam.firebasestorage.app",
  messagingSenderId: "922028137391",
  appId: "1:922028137391:web:cbb9cb064ad3bce425ad5a" 
  })
  const [isConnected, setIsConnected] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  const [showAppId, setShowAppId] = useState(false)

  useEffect(() => {
    loadCurrentConfig()
    testConnection()
  }, [])

  const loadCurrentConfig = () => {
    try {
      const currentConfig = getCurrentFirebaseConfig()
      setConfig({
        apiKey: currentConfig.apiKey || "",
        authDomain: currentConfig.authDomain || "",
        projectId: currentConfig.projectId || "",
        storageBucket: currentConfig.storageBucket || "",
        messagingSenderId: currentConfig.messagingSenderId || "",
        appId: currentConfig.appId || "",
      })
    } catch (error) {
      console.error("Erreur chargement config:", error)
    }
  }

  const testConnection = async () => {
    try {
      setIsLoading(true)
      const connected = await testFirebaseConnection()
      setIsConnected(connected)
    } catch (error) {
      setIsConnected(false)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveConfig = async () => {
    if (!config.apiKey || !config.projectId || !config.appId) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir au minimum l'API Key, Project ID et App ID",
        variant: "destructive",
      })
      return
    }

    try {
      setIsLoading(true)

      // Réinitialiser le service de base de données
      database.reset()

      // Initialiser Firebase avec la nouvelle configuration
      await initializeFirebaseWithConfig(config)

      // Tester la nouvelle connexion
      const connected = await testFirebaseConnection()
      setIsConnected(connected)

      if (connected) {
        // Réinitialiser la base de données avec la nouvelle config
        await database.reinitializeWithNewConfig()

        toast({
          title: "Configuration sauvegardée",
          description: "Firebase a été reconfiguré avec succès",
        })

        // Notifier le parent que la configuration est terminée
        if (onConfigurationComplete) {
          onConfigurationComplete()
        }
      } else {
        toast({
          title: "Attention",
          description: "Configuration sauvegardée mais la connexion a échoué",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Erreur sauvegarde config:", error)
      toast({
        title: "Erreur",
        description: `Impossible de sauvegarder la configuration: ${error instanceof Error ? error.message : "Erreur inconnue"}`,
        variant: "destructive",
      })
      setIsConnected(false)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetConfig = () => {
    setConfig({
      apiKey: "",
      authDomain: "",
      projectId: "",
      storageBucket: "",
      messagingSenderId: "",
      appId: "",
    })
    setIsConnected(null)
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copié",
        description: `${label} copié dans le presse-papiers`,
      })
    })
  }

  const getConnectionStatus = () => {
    if (isLoading) {
      return <Badge variant="secondary">Test en cours...</Badge>
    }
    if (isConnected === true) {
      return (
        <Badge variant="default" className="bg-green-600">
          <CheckCircle className="mr-1 h-3 w-3" />
          Connecté
        </Badge>
      )
    }
    if (isConnected === false) {
      return (
        <Badge variant="destructive">
          <XCircle className="mr-1 h-3 w-3" />
          Déconnecté
        </Badge>
      )
    }
    return (
      <Badge variant="outline">
        <AlertTriangle className="mr-1 h-3 w-3" />
        Non testé
      </Badge>
    )
  }

  const getConfigExample = () => {
    return `// Configuration Firebase pour votre projet
const firebaseConfig = {
  apiKey: "${config.apiKey || "your-api-key"}",
  authDomain: "${config.authDomain || "your-project.firebaseapp.com"}",
  projectId: "${config.projectId || "your-project-id"}",
  storageBucket: "${config.storageBucket || "your-project.appspot.com"}",
  messagingSenderId: "${config.messagingSenderId || "123456789"}",
  appId: "${config.appId || "1:123456789:web:abcdef123456"}"
};`
  }

  return (
    <div className="space-y-6">
      {/* Statut de connexion */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Statut Firebase
            </CardTitle>
            {getConnectionStatus()}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                {isConnected === true && "Connexion Firebase établie avec succès"}
                {isConnected === false && "Impossible de se connecter à Firebase"}
                {isConnected === null && "Statut de connexion non déterminé"}
              </p>
              {config.projectId && (
                <p className="text-xs text-muted-foreground mt-1">
                  Projet: <code className="bg-muted px-1 rounded">{config.projectId}</code>
                </p>
              )}
            </div>
            <Button onClick={testConnection} variant="outline" size="sm" disabled={isLoading}>
              <TestTube className="mr-2 h-4 w-4" />
              Tester
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="config">
            <Settings className="mr-2 h-4 w-4" />
            Configuration
          </TabsTrigger>
          <TabsTrigger value="guide">
            <Database className="mr-2 h-4 w-4" />
            Guide Setup
          </TabsTrigger>
          <TabsTrigger value="advanced">
            <Settings className="mr-2 h-4 w-4" />
            Avancé
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuration Firebase</CardTitle>
              <p className="text-sm text-muted-foreground">
                Configurez les paramètres de connexion à votre projet Firebase
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="apiKey">API Key *</Label>
                  <div className="flex">
                    <Input
                      id="apiKey"
                      type={showApiKey ? "text" : "password"}
                      value={config.apiKey}
                      onChange={(e) => setConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
                      placeholder="AIzaSyC..."
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-2 bg-transparent"
                      onClick={() => setShowApiKey(!showApiKey)}
                    >
                      {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-1 bg-transparent"
                      onClick={() => copyToClipboard(config.apiKey, "API Key")}
                      disabled={!config.apiKey}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="projectId">Project ID *</Label>
                  <div className="flex">
                    <Input
                      id="projectId"
                      value={config.projectId}
                      onChange={(e) => setConfig((prev) => ({ ...prev, projectId: e.target.value }))}
                      placeholder="my-project-id"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-2 bg-transparent"
                      onClick={() => copyToClipboard(config.projectId, "Project ID")}
                      disabled={!config.projectId}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="authDomain">Auth Domain</Label>
                  <Input
                    id="authDomain"
                    value={config.authDomain}
                    onChange={(e) => setConfig((prev) => ({ ...prev, authDomain: e.target.value }))}
                    placeholder="my-project.firebaseapp.com"
                  />
                </div>

                <div>
                  <Label htmlFor="storageBucket">Storage Bucket</Label>
                  <Input
                    id="storageBucket"
                    value={config.storageBucket}
                    onChange={(e) => setConfig((prev) => ({ ...prev, storageBucket: e.target.value }))}
                    placeholder="my-project.appspot.com"
                  />
                </div>

                <div>
                  <Label htmlFor="messagingSenderId">Messaging Sender ID</Label>
                  <Input
                    id="messagingSenderId"
                    value={config.messagingSenderId}
                    onChange={(e) => setConfig((prev) => ({ ...prev, messagingSenderId: e.target.value }))}
                    placeholder="123456789"
                  />
                </div>

                <div>
                  <Label htmlFor="appId">App ID *</Label>
                  <div className="flex">
                    <Input
                      id="appId"
                      type={showAppId ? "text" : "password"}
                      value={config.appId}
                      onChange={(e) => setConfig((prev) => ({ ...prev, appId: e.target.value }))}
                      placeholder="1:123456789:web:abcdef123456"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-2 bg-transparent"
                      onClick={() => setShowAppId(!showAppId)}
                    >
                      {showAppId ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-1 bg-transparent"
                      onClick={() => copyToClipboard(config.appId, "App ID")}
                      disabled={!config.appId}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex justify-between">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Réinitialiser
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Réinitialiser la configuration</AlertDialogTitle>
                      <AlertDialogDescription>
                        Êtes-vous sûr de vouloir effacer tous les paramètres de configuration Firebase ?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuler</AlertDialogCancel>
                      <AlertDialogAction onClick={handleResetConfig}>Réinitialiser</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <Button onClick={handleSaveConfig} disabled={isLoading}>
                  <Save className="mr-2 h-4 w-4" />
                  {isLoading ? "Sauvegarde..." : "Sauvegarder"}
                </Button>
              </div>

              <div className="text-xs text-muted-foreground">
                * Champs obligatoires. Les paramètres sont sauvegardés localement dans le navigateur.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guide" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Guide de Configuration Firebase</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">1. Créer un projet Firebase</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    <li>
                      Allez sur{" "}
                      <a
                        href="https://console.firebase.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        console.firebase.google.com
                      </a>
                    </li>
                    <li>Cliquez sur "Créer un projet"</li>
                    <li>Suivez les étapes de création</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">2. Configurer Firestore</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    <li>Dans votre projet, allez dans "Firestore Database"</li>
                    <li>Cliquez sur "Créer une base de données"</li>
                    <li>Choisissez le mode "Production" ou "Test"</li>
                    <li>Sélectionnez une région proche de vos utilisateurs</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">3. Obtenir la configuration</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    <li>Dans les paramètres du projet (⚙️)</li>
                    <li>Allez dans "Paramètres du projet"</li>
                    <li>Descendez jusqu'à "Vos applications"</li>
                    <li>Cliquez sur "Ajouter une application" puis "Web"</li>
                    <li>Copiez les valeurs de configuration</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">4. Règles de sécurité Firestore</h4>
                  <div className="bg-muted p-3 rounded text-sm font-mono">
                    {`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    ⚠️ Ces règles permettent l'accès complet. Modifiez-les selon vos besoins de sécurité.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuration Avancée</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Configuration JavaScript</h4>
                <div className="bg-muted p-3 rounded text-sm font-mono whitespace-pre-wrap">{getConfigExample()}</div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 bg-transparent"
                  onClick={() => copyToClipboard(getConfigExample(), "Configuration")}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copier la configuration
                </Button>
              </div>

              <Separator />

              <div>
                <h4 className="font-semibold mb-2">Variables d'environnement</h4>
                <div className="bg-muted p-3 rounded text-sm font-mono">
                  {`NEXT_PUBLIC_FIREBASE_API_KEY=${config.apiKey || "your-api-key"}
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${config.authDomain || "your-project.firebaseapp.com"}
NEXT_PUBLIC_FIREBASE_PROJECT_ID=${config.projectId || "your-project-id"}
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${config.storageBucket || "your-project.appspot.com"}
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${config.messagingSenderId || "123456789"}
NEXT_PUBLIC_FIREBASE_APP_ID=${config.appId || "1:123456789:web:abcdef123456"}
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=false`}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 bg-transparent"
                  onClick={() =>
                    copyToClipboard(
                      `NEXT_PUBLIC_FIREBASE_API_KEY=${config.apiKey}\nNEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${config.authDomain}\nNEXT_PUBLIC_FIREBASE_PROJECT_ID=${config.projectId}\nNEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${config.storageBucket}\nNEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${config.messagingSenderId}\nNEXT_PUBLIC_FIREBASE_APP_ID=${config.appId}\nNEXT_PUBLIC_USE_FIREBASE_EMULATOR=false`,
                      "Variables d'environnement",
                    )
                  }
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copier les variables
                </Button>
              </div>

              <Separator />

              <div>
                <h4 className="font-semibold mb-2">Informations de débogage</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <strong>Statut connexion:</strong>{" "}
                    {isConnected === true ? "✅ Connecté" : isConnected === false ? "❌ Déconnecté" : "⚠️ Non testé"}
                  </div>
                  <div>
                    <strong>Environnement:</strong> {process.env.NODE_ENV || "development"}
                  </div>
                  <div>
                    <strong>Émulateur:</strong>{" "}
                    {process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true" ? "Activé" : "Désactivé"}
                  </div>
                  <div>
                    <strong>Dernière config:</strong> {new Date().toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
