"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Database,
  Search,
  Download,
  Trash2,
  RefreshCw,
  BarChart3,
  FileText,
  Calendar,
  DollarSign,
  Users,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { database, type Facture, type DatabaseStats } from "@/lib/neon-database"

export function DatabaseManager() {
  const { toast } = useToast()
  const [stats, setStats] = useState<DatabaseStats>({
    totalFactures: 0,
    totalMontant: 0,
    facturesGenerees: 0,
    facturesNonGenerees: 0,
  })
  const [factures, setFactures] = useState<Facture[]>([])
  const [filteredFactures, setFilteredFactures] = useState<Facture[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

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

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [statsData, facturesData] = await Promise.all([database.getStats(), database.getAllFactures()])

      setStats(statsData)
      setFactures(facturesData)
      setFilteredFactures(facturesData)
    } catch (error) {
      console.error("Erreur chargement données:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les données",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const exportData = async () => {
    try {
      const data = await database.exportData()
      const jsonData = JSON.stringify(data, null, 2)
      const blob = new Blob([jsonData], { type: "application/json" })
      const url = URL.createObjectURL(blob)

      const a = document.createElement("a")
      a.href = url
      a.download = `factures-export-${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast({
        title: "Export réussi",
        description: "Les données ont été exportées avec succès",
      })
    } catch (error) {
      console.error("Erreur export:", error)
      toast({
        title: "Erreur d'export",
        description: "Impossible d'exporter les données",
        variant: "destructive",
      })
    }
  }

  const clearDatabase = async () => {
    if (!confirm("Êtes-vous sûr de vouloir vider complètement la base de données ? Cette action est irréversible.")) {
      return
    }

    try {
      await database.resetDatabase()
      await loadData()
      toast({
        title: "Base de données vidée",
        description: "Toutes les données ont été supprimées",
      })
    } catch (error) {
      console.error("Erreur vidage base:", error)
      toast({
        title: "Erreur",
        description: "Impossible de vider la base de données",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Gestionnaire de Base de Données
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="stats" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="stats" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Statistiques
              </TabsTrigger>
              <TabsTrigger value="search" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                Recherche
              </TabsTrigger>
              <TabsTrigger value="maintenance" className="flex items-center gap-2">
                <Database className="h-4 w-4" />
                Maintenance
              </TabsTrigger>
            </TabsList>

            {/* Onglet Statistiques */}
            <TabsContent value="stats" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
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

                <Card>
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

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">Générées</p>
                        <p className="text-2xl font-bold text-green-600">{stats.facturesGenerees}</p>
                      </div>
                      <Users className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">En Attente</p>
                        <p className="text-2xl font-bold text-orange-600">{stats.facturesNonGenerees}</p>
                      </div>
                      <Calendar className="h-8 w-8 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex gap-2">
                <Button onClick={loadData} disabled={isLoading} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
              </div>
            </TabsContent>

            {/* Onglet Recherche */}
            <TabsContent value="search" className="space-y-4">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Rechercher par numéro, nom ou N° assuré..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1"
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm text-gray-600">Résultats: {filteredFactures.length} facture(s) trouvée(s)</p>

                {filteredFactures.length === 0 ? (
                  <Alert>
                    <AlertDescription>
                      {factures.length === 0
                        ? "Aucune facture en base de données."
                        : "Aucune facture ne correspond à votre recherche."}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {filteredFactures.map((facture) => (
                      <Card key={facture.id} className="border">
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{facture.numfac}</Badge>
                                <Badge variant={facture.generated === "1" ? "default" : "secondary"}>
                                  {facture.generated === "1" ? "Généré" : "En attente"}
                                </Badge>
                              </div>
                              <p className="font-medium">{facture.nom}</p>
                              <p className="text-sm text-gray-600">
                                {facture.datfac.toLocaleDateString("fr-FR")} • {facture.mnt.toFixed(3)} DT
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-600">N° Assuré</p>
                              <p className="font-mono text-sm">{facture.numass}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Onglet Maintenance */}
            <TabsContent value="maintenance" className="space-y-4">
              <Alert>
                <AlertDescription>
                  <strong>Attention:</strong> Les opérations de maintenance peuvent affecter vos données. Assurez-vous
                  d'avoir une sauvegarde avant de procéder.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Export des données</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Exporter toutes les factures au format JSON pour sauvegarde ou analyse.
                    </p>
                    <Button onClick={exportData} className="w-full">
                      <Download className="h-4 w-4 mr-2" />
                      Exporter les données
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-red-200">
                  <CardHeader>
                    <CardTitle className="text-lg text-red-800">Zone de danger</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-red-600">
                      Supprimer définitivement toutes les données de la base. Cette action est irréversible.
                    </p>
                    <Button onClick={clearDatabase} variant="destructive" className="w-full">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Vider la base de données
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
