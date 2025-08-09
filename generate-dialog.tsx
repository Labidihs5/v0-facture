"use client"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CheckCircle, FileText, Download, Database, Package, Loader2 } from 'lucide-react'
import { useToast } from "@/hooks/use-toast"
import { FileGenerator } from "@/lib/file-generator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { database, type Facture, type Lot } from "@/lib/neon-database"
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
export function GenerateDialog() {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [availableLots, setAvailableLots] = useState<Lot[]>([])
  const [selectedLotNumber, setSelectedLotNumber] = useState<string>("")
  const [selectedLot, setSelectedLot] = useState<Lot | null>(null)

  useEffect(() => {
    if (isOpen) {
      loadAvailableLots()
    }
  }, [isOpen])

  const loadAvailableLots = async () => {
    setIsLoading(true)
    try {
      const lots = await database.getAllLotsWithDetails()
      // Filtrer les lots qui ont des factures
      const lotsWithFactures = lots.filter(lot => lot.nombreFactures > 0)
      setAvailableLots(lotsWithFactures)
      
      // Sélectionner automatiquement le lot courant s'il existe
      const currentLot = await database.getCurrentLot()
      if (currentLot && currentLot.nombreFactures > 0) {
        setSelectedLotNumber(currentLot.lotNumber.toString())
        setSelectedLot(currentLot)
      }
    } catch (error) {
      console.error("Erreur chargement lots:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les lots",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleLotSelection = (lotNumber: string) => {
    setSelectedLotNumber(lotNumber)
    const lot = availableLots.find(l => l.lotNumber.toString() === lotNumber)
    setSelectedLot(lot || null)
  }

  const handleGenerate = async () => {
    if (!selectedLot || selectedLot.factures.length === 0) {
      toast({
        title: "Aucune facture",
        description: "Aucune facture à générer dans le lot sélectionné",
        variant: "destructive",
      })
      return
    }

    try {
      setIsGenerating(true)

      // Générer le fichier CNAM
      const result = await FileGenerator.generateCNAMFile(selectedLot.factures)
      
      // Télécharger le fichier
    async function saveTextFile(content: string, filename: string) {
  try {
    await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Documents, // ou Directory.Data
      encoding: Encoding.UTF8,
    })

    console.log('✅ Fichier écrit avec succès:', filename)
  } catch (err) {
    console.error('❌ Erreur lors de l’écriture du fichier :', err)
  }
}
//  await FileGenerator.downloadFile(result.content, result.filename, "text/plain")
await saveTextFile(result.content, result.filename)

      // Marquer le lot comme généré
      await database.generateLot(selectedLot.lotNumber)

      toast({
        title: "Génération réussie",
        description: `Lot ${selectedLot.lotNumber} généré avec ${selectedLot.factures.length} factures`,
      })

      setIsOpen(false)
    } catch (error) {
      console.error("Erreur génération:", error)
      toast({
        title: "Erreur",
        description: "Impossible de générer le lot",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="h-4 w-4 mr-2" />
          Générer Lot
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Génération de Lot
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <span className="ml-2">Chargement des lots...</span>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="lot-select">Sélectionner le lot à générer</Label>
                <Select value={selectedLotNumber} onValueChange={handleLotSelection}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un lot" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLots.map((lot) => (
                      <SelectItem key={lot.lotNumber} value={lot.lotNumber.toString()}>
                        <div className="flex items-center justify-between w-full">
                          <span>Lot #{lot.lotNumber}</span>
                          <div className="flex items-center gap-2 ml-4">
                            <Badge variant={lot.statut === "GENERE" ? "default" : "secondary"} className="text-xs">
                              {lot.statut}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {lot.nombreFactures} factures
                            </span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedLot && (
                <Alert>
                  <Package className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span><strong>Lot #{selectedLot.lotNumber}</strong></span>
                        <Badge variant={selectedLot.statut === "GENERE" ? "default" : "secondary"}>
                          {selectedLot.statut}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                          <div><strong>{selectedLot.nombreFactures} </strong> factures à générer</div>
                          <div><strong>{selectedLot.montantTotal} DT</strong> au total</div>
                          {selectedLot.dateGeneration && (
                            <div>Généré le {selectedLot.dateGeneration.toLocaleDateString("fr-FR")}</div>
                          )}
                        </div>
                      {selectedLot.statut === "GENERE" && (
                        <div className="text-xs text-orange-600 mt-2">
                          ⚠️ Ce lot a déjà été généré. Une nouvelle génération remplacera la précédente.
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !selectedLot || selectedLot.factures.length === 0}
                  className="flex-1"
                >
                  {isGenerating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Database className="h-4 w-4 mr-2" />
                  )}
                  {isGenerating ? "Génération..." : "Générer le Lot"}
                </Button>
                <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isGenerating}>
                  Annuler
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
