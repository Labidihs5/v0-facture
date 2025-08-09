"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Package, Plus, FileText, Calendar, DollarSign, CheckCircle, Clock, Send, Printer, Download, Loader2 } from 'lucide-react'
import { useToast } from "@/hooks/use-toast"
import { database, type Lot, type Facture } from "@/lib/neon-database"
import { PrintService } from "@/print-service"
import { FileGenerator } from "@/lib/file-generator"

export function LotManager() {
  const { toast } = useToast()
  const [lots, setLots] = useState<Lot[]>([])
  const [facturesNonAssignees, setFacturesNonAssignees] = useState<Facture[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isCreatingLot, setIsCreatingLot] = useState(false)
  const [selectedFactures, setSelectedFactures] = useState<number[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [lotsData, facturesNonGenerees] = await Promise.all([
        database.getAllLots(),
        database.getUnGeneratedFactures()
      ])

      setLots(lotsData)
      setFacturesNonAssignees(facturesNonGenerees.filter(f => !f.lotNumber))
    } catch (error) {
      console.error("Erreur chargement données:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les données des lots",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const createLot = async () => {
    if (selectedFactures.length === 0) {
      toast({
        title: "Aucune facture sélectionnée",
        description: "Veuillez sélectionner au moins une facture pour créer un lot",
        variant: "destructive",
      })
      return
    }

    setIsCreatingLot(true)
    try {
      const facturesToAssign = facturesNonAssignees.filter(f => 
        f.id && selectedFactures.includes(f.id)
      )

      const newLot = await database.createLot(facturesToAssign)

      toast({
        title: "Lot créé",
        description: `Lot ${newLot.lotNumber} créé avec ${facturesToAssign.length} factures`,
      })

      setSelectedFactures([])
      await loadData()
    } catch (error) {
      console.error("Erreur création lot:", error)
      toast({
        title: "Erreur",
        description: "Impossible de créer le lot",
        variant: "destructive",
      })
    } finally {
      setIsCreatingLot(false)
    }
  }

  const generateLot = async (lotNumber: number) => {
    try {
      const success = await database.generateLot(lotNumber)

      if (success) {
        toast({
          title: "Lot généré",
          description: `Le lot ${lotNumber} a été généré avec succès`,
        })
        await loadData()
      } else {
        throw new Error("Échec de la génération")
      }
    } catch (error) {
      console.error("Erreur génération lot:", error)
      toast({
        title: "Erreur",
        description: "Impossible de générer le lot",
        variant: "destructive",
      })
    }
  }

  const printLot = async (lot: Lot) => {
    try {
      // Créer les données du bordereau
      const bordereauData = {
        numero: lot.lotNumber.toString(),
        annee: new Date().getFullYear(),
        dateGeneration: lot.dateGeneration || new Date(),
        factures: lot.factures.map(f => ({
          numfac: f.numfac,
          nom: f.nom,
          datfac: f.datfac,
          montant: f.mnt,
        })),
        totalGeneral: lot.montantTotal,
      }

      await PrintService.printBordereau(bordereauData)

      toast({
        title: "Impression lancée",
        description: `Bordereau du lot ${lot.lotNumber} envoyé à l'imprimante`,
      })
    } catch (error) {
      console.error("Erreur impression:", error)
      toast({
        title: "Erreur d'impression",
        description: "Impossible d'imprimer le bordereau",
        variant: "destructive",
      })
    }
  }

  const exportLot = async (lot: Lot) => {
    try {
      const { content, filename } = await FileGenerator.generateCNAMFile(lot.factures)
      FileGenerator.downloadFile(content, filename, "text/plain")

      toast({
        title: "Export réussi",
        description: `Fichier ${filename} téléchargé`,
      })
    } catch (error) {
      console.error("Erreur export:", error)
      toast({
        title: "Erreur d'export",
        description: "Impossible d'exporter le lot",
        variant: "destructive",
      })
    }
  }

  const toggleFactureSelection = (factureId: number) => {
    setSelectedFactures(prev => 
      prev.includes(factureId)
        ? prev.filter(id => id !== factureId)
        : [...prev, factureId]
    )
  }

  const selectAllFactures = () => {
    const allIds = facturesNonAssignees.map(f => f.id).filter(Boolean) as number[]
    setSelectedFactures(allIds)
  }

  const clearSelection = () => {
    setSelectedFactures([])
  }

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case "BROUILLON":
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Brouillon</Badge>
      case "GENERE":
        return <Badge variant="default"><CheckCircle className="h-3 w-3 mr-1" />Généré</Badge>
      case "TRANSMIS":
        return <Badge variant="outline"><Send className="h-3 w-3 mr-1" />Transmis</Badge>
      default:
        return <Badge variant="secondary">{statut}</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2">Chargement des lots...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Gestionnaire de Lots
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="lots" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="lots" className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                Lots existants ({lots.length})
              </TabsTrigger>
              <TabsTrigger value="create" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Créer un lot ({facturesNonAssignees.length} factures)
              </TabsTrigger>
            </TabsList>

            {/* Liste des lots existants */}
            <TabsContent value="lots" className="space-y-4">
              {lots.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    Aucun lot créé. Utilisez l'onglet "Créer un lot" pour commencer.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  {lots.map((lot) => (
                    <Card key={lot.id} className="border">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="bg-blue-100 p-2 rounded-lg">
                              <Package className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">Lot #{lot.lotNumber}</h3>
                              <p className="text-sm text-gray-600">
                                Créé le {lot.dateCreation.toLocaleDateString("fr-FR")}
                              </p>
                            </div>
                          </div>
                          {getStatutBadge(lot.statut)}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">
                              <strong>{lot.nombreFactures}</strong> factures
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">
                              <strong>{lot.montantTotal.toFixed(3)} DT</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">
                              {lot.dateGeneration 
                                ? `Généré le ${lot.dateGeneration.toLocaleDateString("fr-FR")}`
                                : "Non généré"
                              }
                            </span>
                          </div>
                        </div>

                        <Separator className="my-4" />

                        <div className="flex flex-wrap gap-2">
                          {lot.statut === "BROUILLON" && (
                            <Button
                              onClick={() => generateLot(lot.lotNumber)}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Générer
                            </Button>
                          )}
                          
                          {lot.statut === "GENERE" && (
                            <>
                              <Button
                                onClick={() => printLot(lot)}
                                size="sm"
                                variant="outline"
                              >
                                <Printer className="h-4 w-4 mr-1" />
                                Imprimer
                              </Button>
                              <Button
                                onClick={() => exportLot(lot)}
                                size="sm"
                                variant="outline"
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Exporter
                              </Button>
                            </>
                          )}
                        </div>

                        {/* Liste des factures du lot */}
                        {lot.factures.length > 0 && (
                          <div className="mt-4">
                            <h4 className="font-medium mb-2">Factures incluses:</h4>
                            <div className="max-h-32 overflow-y-auto space-y-1">
                              {lot.factures.map((facture) => (
                                <div key={facture.id} className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded">
                                  <span>{facture.numfac} - {facture.nom}</span>
                                  <span className="font-medium">{facture.mnt.toFixed(3)} DT</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Création d'un nouveau lot */}
            <TabsContent value="create" className="space-y-4">
              {facturesNonAssignees.length === 0 ? (
                <Alert>
                  <AlertDescription>
                    Aucune facture disponible pour créer un lot. Toutes les factures sont déjà assignées à des lots ou générées.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-4">
                  {/* Actions de sélection */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">
                        {selectedFactures.length} facture(s) sélectionnée(s)
                      </span>
                      {selectedFactures.length > 0 && (
                        <span className="text-sm font-medium text-blue-600">
                          Total: {facturesNonAssignees
                            .filter(f => f.id && selectedFactures.includes(f.id))
                            .reduce((sum, f) => sum + f.mnt, 0)
                            .toFixed(3)} DT
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={selectAllFactures}
                        size="sm"
                        variant="outline"
                        disabled={selectedFactures.length === facturesNonAssignees.length}
                      >
                        Tout sélectionner
                      </Button>
                      <Button
                        onClick={clearSelection}
                        size="sm"
                        variant="outline"
                        disabled={selectedFactures.length === 0}
                      >
                        Désélectionner
                      </Button>
                    </div>
                  </div>

                  {/* Liste des factures disponibles */}
                  <div className="border rounded-lg max-h-96 overflow-y-auto">
                    {facturesNonAssignees.map((facture) => (
                      <div
                        key={facture.id}
                        className={`flex items-center justify-between p-3 border-b last:border-b-0 cursor-pointer hover:bg-gray-50 ${
                          facture.id && selectedFactures.includes(facture.id) ? "bg-blue-50 border-blue-200" : ""
                        }`}
                        onClick={() => facture.id && toggleFactureSelection(facture.id)}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={facture.id ? selectedFactures.includes(facture.id) : false}
                            onChange={() => facture.id && toggleFactureSelection(facture.id)}
                            className="rounded"
                          />
                          <div>
                            <div className="font-medium">{facture.numfac}</div>
                            <div className="text-sm text-gray-600">{facture.nom}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{facture.mnt.toFixed(3)} DT</div>
                          <div className="text-sm text-gray-600">
                            {facture.datfac.toLocaleDateString("fr-FR")}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bouton de création */}
                  <div className="flex justify-end">
                    <Button
                      onClick={createLot}
                      disabled={selectedFactures.length === 0 || isCreatingLot}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isCreatingLot ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4 mr-2" />
                      )}
                      Créer le lot ({selectedFactures.length} factures)
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
