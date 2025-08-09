"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { FileText, Plus, Search, Settings, QrCode, DollarSign, CheckCircle, XCircle, Loader2, AlertTriangle, Database, Package } from 'lucide-react'
import { useToast } from "@/hooks/use-toast"
import { database, type Facture, type DatabaseStats } from "@/lib/neon-database"
import { GenerateDialog } from "@/generate-dialog"
import { QRScanner } from "@/qr-scanner"
import { NeonConfig } from "@/neon-config"
import { EditFactureDialog } from "@/edit-facture-dialog"
import { PrintAllDialog } from "@/print-all-dialog"
import { DatabaseManager } from "@/database-manager"
import { LotManager } from "@/lot-manager"

type AppState = "loading" | "ready" | "error" | "config_required"

export default function CNAMApp() {
  const { toast } = useToast()

  // États de l'application
  const [appState, setAppState] = useState<AppState>("loading")
  const [initError, setInitError] = useState<string>("")
  const [isInitialized, setIsInitialized] = useState(false)
  const [factures, setFactures] = useState<Facture[]>([])
  const [filteredFactures, setFilteredFactures] = useState<Facture[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [stats, setStats] = useState<DatabaseStats>({
    totalFactures: 0,
    totalMontant: 0,
    facturesGenerees: 0,
    facturesNonGenerees: 0,
    totalLots: 0,
    lotsGeneres: 0,
  })

  // États du formulaire
  const [formData, setFormData] = useState<Omit<Facture, "id">>({
    numfac: "",
    datfac: new Date(),
    nom: "",
    numass: "",
    cleass: "",
    burreg: "",
    annee: new Date().getFullYear(),
    annprc: new Date().getFullYear(),
    numprc: "",
    ddeb: new Date(),
    dfn: new Date(),
    designation: "",
    nombreseance: 0,
    nombresemaine: 0,
    nombre: 0,
    puttc: 11.5,
    mntht: 0,
    mnttva: 0,
    mnt: 0,
    montantEnLettres: "",
    generated: "0",
  })

  // Initialisation de l'application
  useEffect(() => {
    let isMounted = true

    const initializeApp = async () => {
      if (isInitialized) return

      try {
        console.log("🚀 Initialisation de l'application CNAM...")
        setAppState("loading")
        setInitError("")

        // Initialiser la base de données avec gestion d'erreur
        await database.init()

        if (!isMounted) return

        // Charger les données initiales
        await loadData()

        if (!isMounted) return

        // Générer un numéro de facture pour le formulaire
        const nextNumber = await database.generateFactureNumber()
        setFormData((prev) => ({ ...prev, numfac: nextNumber }))

        setIsInitialized(true)
        setAppState("ready")

        console.log("✅ Application CNAM initialisée avec succès")

        toast({
          title: "Application prête",
          description: "L'application CNAM a été initialisée avec succès",
        })
      } catch (error) {
        console.error("❌ Erreur initialisation application:", error)

        if (!isMounted) return

        const errorMessage = error instanceof Error ? error.message : "Erreur inconnue"
        setInitError(errorMessage)

        // Déterminer le type d'erreur
        if (
          errorMessage.includes("connexion") ||
          errorMessage.includes("configuration") ||
          errorMessage.includes("Database")
        ) {
          setAppState("config_required")
          toast({
            title: "Configuration requise",
            description: "Veuillez configurer la connexion à Neon Database",
            variant: "destructive",
          })
        } else {
          setAppState("error")
          toast({
            title: "Erreur d'initialisation",
            description: errorMessage,
            variant: "destructive",
          })
        }
      }
    }

    initializeApp()

    return () => {
      isMounted = false
    }
  }, []) // Dépendance vide pour s'exécuter une seule fois

  // Chargement des données
  const loadData = async () => {
    try {
      console.log("📊 Chargement des données...")

      const [facturesData, statsData] = await Promise.all([database.getAllFactures(), database.getStats()])

      setFactures(facturesData)
      setFilteredFactures(facturesData)
      setStats(statsData)

      console.log(`✅ ${facturesData.length} factures chargées`)
    } catch (error) {
      console.error("Erreur chargement données:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les données",
        variant: "destructive",
      })
    }
  }

  // Filtrage des factures
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredFactures(factures)
    } else {
      const filtered = factures.filter(
        (facture) =>
          facture.numfac.toLowerCase().includes(searchTerm.toLowerCase()) ||
          facture.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
          facture.numass.includes(searchTerm),
      )
      setFilteredFactures(filtered)
    }
  }, [searchTerm, factures])

  // Gestion du formulaire
  const handleInputChange = (field: keyof Omit<Facture, "id">, value: any) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }

      // Calculs automatiques pour les montants
      if (["nombreseance", "nombresemaine", "puttc"].includes(field)) {
        const nombreseance = field === "nombreseance" ? value : updated.nombreseance
        const nombresemaine = field === "nombresemaine" ? value : updated.nombresemaine
        const puttc = field === "puttc" ? value : updated.puttc

        const nombre = (nombreseance || 0) * (nombresemaine || 0)
        const mntht = nombre * (puttc || 0)
        const mnttva = mntht * 0.07
        const mnt = mntht + mnttva

        return {
          ...updated,
          nombre,
          mntht: Number.parseFloat(mntht.toFixed(3)),
          mnttva: Number.parseFloat(mnttva.toFixed(3)),
          mnt: Number.parseFloat(mnt.toFixed(3)),
        }
      }

      return updated
    })
  }

  // Sauvegarde d'une facture
  const handleSaveFacture = async () => {
    if (!formData.numfac || !formData.nom) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir au minimum le numéro de facture et le nom",
        variant: "destructive",
      })
      return
    }

    try {
      console.log("💾 Sauvegarde de la facture:", formData.numfac)

      const savedFacture = await database.saveFacture(formData)

      if (savedFacture) {
        await loadData()

        // Générer un nouveau numéro pour la prochaine facture
        const nextNumber = await database.generateFactureNumber()

        // Réinitialiser le formulaire
        setFormData({
          numfac: nextNumber,
          datfac: new Date(),
          nom: "",
          numass: "",
          cleass: "",
          burreg: "",
          annee: new Date().getFullYear(),
          annprc: new Date().getFullYear(),
          numprc: "",
          ddeb: new Date(),
          dfn: new Date(),
          designation: "",
          nombreseance: 0,
          nombresemaine: 0,
          nombre: 0,
          puttc: 11.5,
          mntht: 0,
          mnttva: 0,
          mnt: 0,
          montantEnLettres: "",
          generated: "0",
        })

        toast({
          title: "Succès",
          description: `Facture ${savedFacture.numfac} sauvegardée avec succès`,
        })
      }
    } catch (error) {
      console.error("Erreur sauvegarde:", error)
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de sauvegarder la facture",
        variant: "destructive",
      })
    }
  }

  // Suppression d'une facture
  const handleDeleteFacture = async (id: number) => {
    try {
      const success = await database.deleteFacture(id)

      if (success) {
        await loadData()
        toast({
          title: "Succès",
          description: "Facture supprimée avec succès",
        })
      }
    } catch (error) {
      console.error("Erreur suppression:", error)
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la facture",
        variant: "destructive",
      })
    }
  }

  // Gestion de la configuration terminée
  const handleConfigurationComplete = async () => {
    console.log("🔄 Configuration terminée, redémarrage de l'application...")
    setIsInitialized(false)
    setAppState("loading")

    // Redémarrer l'initialisation
    try {
      await database.init()
      await loadData()

      const nextNumber = await database.generateFactureNumber()
      setFormData((prev) => ({ ...prev, numfac: nextNumber }))

      setIsInitialized(true)
      setAppState("ready")

      toast({
        title: "Configuration terminée",
        description: "Application redémarrée avec succès",
      })
    } catch (error) {
      console.error("Erreur redémarrage:", error)
      setAppState("error")
      setInitError(error instanceof Error ? error.message : "Erreur de redémarrage")
    }
  }

  // Callback pour rafraîchir les données après modification
  const handleFactureUpdated = () => {
    loadData()
  }

  // Affichage du chargement
  if (appState === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Initialisation CNAM</h2>
            <p className="text-gray-600 text-center">Connexion à Neon Database en cours...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Affichage de l'erreur de configuration
  if (appState === "config_required") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-6 w-6 text-orange-600" />
                <div>
                  <CardTitle className="text-orange-800">Configuration Neon Database Requise</CardTitle>
                  <p className="text-orange-600 text-sm mt-1">
                    Impossible de se connecter à la base de données. Configuration nécessaire.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-orange-100 p-3 rounded text-sm text-orange-800">
                <strong>Erreur:</strong> {initError}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Configuration Neon Database
              </CardTitle>
            </CardHeader>
            <CardContent>
              <NeonConfig onConfigurationComplete={handleConfigurationComplete} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Affichage d'erreur générale
  if (appState === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-96 border-red-200">
          <CardContent className="p-8 text-center">
            <AlertTriangle className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2 text-red-800">Erreur d'Initialisation</h2>
            <p className="text-red-600 mb-4">{initError}</p>
            <div className="space-y-2">
              <Button onClick={() => window.location.reload()} className="w-full">
                Recharger la page
              </Button>
              <Button onClick={() => setAppState("config_required")} variant="outline" className="w-full">
                Configurer la base de données
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Interface principale
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto p-4 space-y-6">
        {/* En-tête */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold text-blue-800 flex items-center justify-center gap-3">
              <FileText className="h-8 w-8" />
              CNAM - Gestion des Factures
            </CardTitle>
            <p className="text-gray-600">Système de facturation avec gestion par lots</p>
          </CardHeader>
        </Card>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Factures</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.totalFactures}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Montant Total</p>
                  <p className="text-2xl font-bold text-green-600">{stats.totalMontant.toFixed(3)} DT</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Générées</p>
                  <p className="text-2xl font-bold text-green-600">{stats.facturesGenerees}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">En Attente</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.facturesNonGenerees}</p>
                </div>
                <XCircle className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Lots</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.totalLots}</p>
                </div>
                <Package className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Lots Générés</p>
                  <p className="text-2xl font-bold text-indigo-600">{stats.lotsGeneres}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-indigo-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Interface principale */}
        <Tabs defaultValue="factures" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6 bg-white/80 backdrop-blur-sm">
            <TabsTrigger value="factures" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Factures
            </TabsTrigger>
            <TabsTrigger value="nouvelle" className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Nouvelle
            </TabsTrigger>
            <TabsTrigger value="lots" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Lots
            </TabsTrigger>
            <TabsTrigger value="scanner" className="flex items-center gap-2">
              <QrCode className="h-4 w-4" />
              Scanner
            </TabsTrigger>
            <TabsTrigger value="database" className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Manage DB
            </TabsTrigger>
            <TabsTrigger value="config" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configuration
            </TabsTrigger>
          </TabsList>

          {/* Liste des factures */}
          <TabsContent value="factures" className="space-y-4">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Liste des Factures ({filteredFactures.length})
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <PrintAllDialog />
                    <GenerateDialog factures={filteredFactures} />
                    <Search className="h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Rechercher une facture..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-64"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredFactures.length === 0 ? (
                    <Alert>
                      <AlertDescription>
                        {factures.length === 0
                          ? "Aucune facture trouvée. Créez votre première facture dans l'onglet 'Nouvelle'."
                          : "Aucune facture ne correspond à votre recherche."}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    filteredFactures.map((facture) => (
                      <Card key={facture.id} className="border border-gray-200">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{facture.numfac}</Badge>
                                <Badge variant={facture.generated === "1" ? "default" : "secondary"}>
                                  {facture.generated === "1" ? "Généré" : "En attente"}
                                </Badge>
                                {facture.lotNumber && (
                                  <Badge variant="outline" className="bg-purple-50 text-purple-700">
                                    Lot #{facture.lotNumber}
                                  </Badge>
                                )}
                              </div>
                              <p className="font-medium">{facture.nom}</p>
                              <p className="text-sm text-gray-600">
                                {facture.datfac.toLocaleDateString("fr-FR")} • {facture.mnt.toFixed(3)} DT
                              </p>
                              {facture.designation && (
                                <p className="text-xs text-gray-500 truncate max-w-md">{facture.designation}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <EditFactureDialog facture={facture} onFactureUpdated={handleFactureUpdated} />
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => facture.id && handleDeleteFacture(facture.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                Supprimer
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Nouvelle facture */}
          <TabsContent value="nouvelle" className="space-y-4">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Nouvelle Facture
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="numfac">N° Facture *</Label>
                    <Input
                      id="numfac"
                      value={formData.numfac}
                      onChange={(e) => handleInputChange("numfac", e.target.value)}
                      placeholder="Ex: FAC-2024-001"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="datfac">Date Facture</Label>
                    <Input
                      id="datfac"
                      type="date"
                      value={formData.datfac.toISOString().split("T")[0]}
                      onChange={(e) => handleInputChange("datfac", new Date(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="nom">Nom et Prénom *</Label>
                    <Input
                      id="nom"
                      value={formData.nom}
                      onChange={(e) => handleInputChange("nom", e.target.value)}
                      placeholder="Nom complet du patient"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="numass">N° Assuré Social</Label>
                    <Input
                      id="numass"
                      value={formData.numass}
                      onChange={(e) => handleInputChange("numass", e.target.value)}
                      placeholder="Numéro d'assuré social"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cleass">Clé</Label>
                    <Input
                      id="cleass"
                      value={formData.cleass}
                      onChange={(e) => handleInputChange("cleass", e.target.value)}
                      placeholder="Clé de contrôle"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="burreg">Bureau Régional</Label>
                    <Input
                      id="burreg"
                      value={formData.burreg}
                      onChange={(e) => handleInputChange("burreg", e.target.value)}
                      placeholder="Bureau régional"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="annee">Année</Label>
                    <Input
                      id="annee"
                      type="number"
                      value={formData.annee}
                      onChange={(e) => handleInputChange("annee", Number.parseInt(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="numprc">N° PEC</Label>
                    <Input
                      id="numprc"
                      value={formData.numprc}
                      onChange={(e) => handleInputChange("numprc", e.target.value)}
                      placeholder="Numéro de prise en charge"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ddeb">Date Début</Label>
                    <Input
                      id="ddeb"
                      type="date"
                      value={formData.ddeb.toISOString().split("T")[0]}
                      onChange={(e) => handleInputChange("ddeb", new Date(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dfn">Date Fin</Label>
                    <Input
                      id="dfn"
                      type="date"
                      value={formData.dfn.toISOString().split("T")[0]}
                      onChange={(e) => handleInputChange("dfn", new Date(e.target.value))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="nombreseance">Nb Séances</Label>
                    <Input
                      id="nombreseance"
                      type="number"
                      value={formData.nombreseance}
                      onChange={(e) => handleInputChange("nombreseance", Number.parseInt(e.target.value) || 0)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="nombresemaine">Nb Semaines</Label>
                    <Input
                      id="nombresemaine"
                      type="number"
                      value={formData.nombresemaine}
                      onChange={(e) => handleInputChange("nombresemaine", Number.parseInt(e.target.value) || 0)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="puttc">Prix Unitaire TTC</Label>
                    <Input
                      id="puttc"
                      type="number"
                      step="0.001"
                      value={formData.puttc}
                      onChange={(e) => handleInputChange("puttc", Number.parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="designation">Désignation</Label>
                  <Textarea
                    id="designation"
                    value={formData.designation}
                    onChange={(e) => handleInputChange("designation", e.target.value)}
                    placeholder="Description de la prestation"
                    rows={3}
                  />
                </div>

                <Separator />

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50 p-4 rounded-lg">
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Total</p>
                    <p className="text-lg font-bold">{formData.nombre}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Montant HT</p>
                    <p className="text-lg font-bold">{formData.mntht.toFixed(3)} DT</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">TVA 7%</p>
                    <p className="text-lg font-bold">{formData.mnttva.toFixed(3)} DT</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600">Total TTC</p>
                    <p className="text-xl font-bold text-blue-600">{formData.mnt.toFixed(3)} DT</p>
                  </div>
                </div>

                <Button onClick={handleSaveFacture} className="w-full" size="lg">
                  <Plus className="mr-2 h-4 w-4" />
                  Sauvegarder la Facture
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Gestion des lots */}
          <TabsContent value="lots">
            <LotManager />
          </TabsContent>

          {/* Scanner QR */}
          <TabsContent value="scanner">
            <QRScanner />
          </TabsContent>

          {/* Database Manager */}
          <TabsContent value="database">
            <DatabaseManager />
          </TabsContent>

          {/* Configuration */}
          <TabsContent value="config">
            <NeonConfig onConfigurationComplete={handleConfigurationComplete} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
