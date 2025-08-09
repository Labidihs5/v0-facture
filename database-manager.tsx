"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Database, Search, Download, Trash2, RefreshCw, BarChart3, FileText, Calendar, DollarSign, Users, TrendingUp, Package, Clock } from 'lucide-react'
import { useToast } from "@/hooks/use-toast"
import { database, type Facture, type DatabaseStats } from "@/lib/neon-database"

interface StatsByYear {
  annee: number
  totalFactures: number
  totalMontant: number
  facturesGenerees: number
  facturesNonGenerees: number
  montantMoyen: number
}

interface StatsByMonth {
  mois: number
  nomMois: string
  totalFactures: number
  totalMontant: number
  facturesGenerees: number
  facturesNonGenerees: number
  montantMoyen: number
}

interface StatsByLot {
  lotNumber: number
  statut: string
  dateCreation: Date
  dateGeneration: Date | null
  totalFactures: number
  totalMontant: number
  facturesGenerees: number
  facturesNonGenerees: number
  montantMoyen: number
}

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

  // Nouvelles données pour les statistiques avancées
  const [statsByYear, setStatsByYear] = useState<StatsByYear[]>([])
  const [statsByMonth, setStatsByMonth] = useState<StatsByMonth[]>([])
  const [statsByLot, setStatsByLot] = useState<StatsByLot[]>([])
  const [availableYears, setAvailableYears] = useState<number[]>([])
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())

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

  const loadAdvancedStats = async () => {
    setIsLoading(true)
    try {
      const [yearStats, monthStats, lotStats, years] = await Promise.all([
        database.getStatsByYear(),
        database.getStatsByMonth(selectedYear),
        database.getStatsByLot(),
        database.getAvailableYears(),
      ])

      setStatsByYear(yearStats)
      setStatsByMonth(monthStats)
      setStatsByLot(lotStats)
      setAvailableYears(years)
    } catch (error) {
      console.error("Erreur chargement statistiques avancées:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les statistiques avancées",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadMonthStats = async (year: number) => {
    try {
      const monthStats = await database.getStatsByMonth(year)
      setStatsByMonth(monthStats)
    } catch (error) {
      console.error("Erreur chargement statistiques mensuelles:", error)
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

  const formatCurrency = (amount: number) => {
    return `${amount.toFixed(3)} DT`
  }

  const getStatutBadgeVariant = (statut: string) => {
    switch (statut) {
      case "GENERE":
        return "default"
      case "BROUILLON":
        return "secondary"
      case "TRANSMIS":
        return "outline"
      default:
        return "secondary"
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
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="stats" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Statistiques
              </TabsTrigger>
              <TabsTrigger value="stats-year" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Par Année
              </TabsTrigger>
              <TabsTrigger value="stats-month" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Par Mois
              </TabsTrigger>
              <TabsTrigger value="stats-lot" className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                Par Lots
              </TabsTrigger>
              <TabsTrigger value="search" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                Recherche
              </TabsTrigger>
            </TabsList>

            {/* Onglet Statistiques Générales */}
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
                        <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalMontant)}</p>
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
                      <Clock className="h-8 w-8 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex gap-2">
                <Button onClick={loadData} disabled={isLoading} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
                <Button onClick={exportData} variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Exporter
                </Button>
                <Button onClick={clearDatabase} variant="destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Vider la base
                </Button>
              </div>
            </TabsContent>

            {/* Onglet Statistiques par Année */}
            <TabsContent value="stats-year" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Statistiques par Année</h3>
                <Button onClick={loadAdvancedStats} disabled={isLoading} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
              </div>

              {statsByYear.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    Aucune donnée disponible. Cliquez sur "Actualiser" pour charger les statistiques.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {statsByYear.slice(0, 3).map((yearStat) => (
                      <Card key={yearStat.annee}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg">{yearStat.annee}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Factures:</span>
                            <span className="font-medium">{yearStat.totalFactures}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Montant:</span>
                            <span className="font-medium">{formatCurrency(yearStat.totalMontant)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Générées:</span>
                            <span className="font-medium text-green-600">{yearStat.facturesGenerees}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">En attente:</span>
                            <span className="font-medium text-orange-600">{yearStat.facturesNonGenerees}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Moyenne:</span>
                            <span className="font-medium">{formatCurrency(yearStat.montantMoyen)}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Détail par Année</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Année</TableHead>
                            <TableHead>Total Factures</TableHead>
                            <TableHead>Montant Total</TableHead>
                            <TableHead>Générées</TableHead>
                            <TableHead>En Attente</TableHead>
                            <TableHead>Montant Moyen</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {statsByYear.map((yearStat) => (
                            <TableRow key={yearStat.annee}>
                              <TableCell className="font-medium">{yearStat.annee}</TableCell>
                              <TableCell>{yearStat.totalFactures}</TableCell>
                              <TableCell>{formatCurrency(yearStat.totalMontant)}</TableCell>
                              <TableCell>
                                <Badge variant="default">{yearStat.facturesGenerees}</Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary">{yearStat.facturesNonGenerees}</Badge>
                              </TableCell>
                              <TableCell>{formatCurrency(yearStat.montantMoyen)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Onglet Statistiques par Mois */}
            <TabsContent value="stats-month" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Statistiques par Mois</h3>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedYear.toString()}
                    onValueChange={(value) => {
                      const year = parseInt(value)
                      setSelectedYear(year)
                      loadMonthStats(year)
                    }}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableYears.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={loadAdvancedStats} disabled={isLoading} variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Actualiser
                  </Button>
                </div>
              </div>

              {statsByMonth.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    Aucune donnée disponible pour l'année {selectedYear}. Cliquez sur "Actualiser" pour charger les statistiques.
                  </AlertDescription>
                </Alert>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Détail par Mois - {selectedYear}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Mois</TableHead>
                          <TableHead>Total Factures</TableHead>
                          <TableHead>Montant Total</TableHead>
                          <TableHead>Générées</TableHead>
                          <TableHead>En Attente</TableHead>
                          <TableHead>Montant Moyen</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {statsByMonth.map((monthStat) => (
                          <TableRow key={monthStat.mois}>
                            <TableCell className="font-medium">{monthStat.nomMois}</TableCell>
                            <TableCell>{monthStat.totalFactures}</TableCell>
                            <TableCell>{formatCurrency(monthStat.totalMontant)}</TableCell>
                            <TableCell>
                              <Badge variant="default">{monthStat.facturesGenerees}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{monthStat.facturesNonGenerees}</Badge>
                            </TableCell>
                            <TableCell>{formatCurrency(monthStat.montantMoyen)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Onglet Statistiques par Lots */}
            <TabsContent value="stats-lot" className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Statistiques par Lots</h3>
                <Button onClick={loadAdvancedStats} disabled={isLoading} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Actualiser
                </Button>
              </div>

              {statsByLot.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    Aucun lot disponible. Cliquez sur "Actualiser" pour charger les statistiques.
                  </AlertDescription>
                </Alert>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Détail par Lots</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>N° Lot</TableHead>
                          <TableHead>Statut</TableHead>
                          <TableHead>Date Création</TableHead>
                          <TableHead>Date Génération</TableHead>
                          <TableHead>Factures</TableHead>
                          <TableHead>Montant Total</TableHead>
                          <TableHead>Générées</TableHead>
                          <TableHead>En Attente</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {statsByLot.map((lotStat) => (
                          <TableRow key={lotStat.lotNumber}>
                            <TableCell className="font-medium">Lot {lotStat.lotNumber}</TableCell>
                            <TableCell>
                              <Badge variant={getStatutBadgeVariant(lotStat.statut)}>
                                {lotStat.statut}
                              </Badge>
                            </TableCell>
                            <TableCell>{lotStat.dateCreation.toLocaleDateString("fr-FR")}</TableCell>
                            <TableCell>
                              {lotStat.dateGeneration
                                ? lotStat.dateGeneration.toLocaleDateString("fr-FR")
                                : "-"}
                            </TableCell>
                            <TableCell>{lotStat.totalFactures}</TableCell>
                            <TableCell>{formatCurrency(lotStat.totalMontant)}</TableCell>
                            <TableCell>
                              <Badge variant="default">{lotStat.facturesGenerees}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{lotStat.facturesNonGenerees}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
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
                                {facture.lotNumber && (
                                  <Badge variant="outline">Lot {facture.lotNumber}</Badge>
                                )}
                              </div>
                              <p className="font-medium">{facture.nom}</p>
                              <p className="text-sm text-gray-600">
                                {facture.datfac.toLocaleDateString("fr-FR")} • {formatCurrency(facture.mnt)}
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
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
