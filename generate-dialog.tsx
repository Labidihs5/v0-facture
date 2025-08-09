"use client"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { CheckCircle,FileText, Download, Database, FileSpreadsheet, FileJson } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { FileGenerator } from "@/lib/file-generator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { Facture } from "@/lib/database"
import { database, type Facture } from "@/lib/neon-database"
interface GenerateDialogProps {
  factures: Facture
}

export function GenerateDialog({ facture }: GenerateDialogProps) {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [fileType, setFileType] = useState<"cnam" | "csv" | "json">("cnam")
  const [isGenerating, setIsGenerating] = useState(false)
  useEffect(() => {
    if (isOpen) {
      loadUnGeneratedFactures()
    }
  }, [isOpen])

  const loadUnGeneratedFactures = async () => {
    setIsGenerating(true)
    try {
      const factures = await database.getUnGeneratedFactures()
      setUnGeneratedFactures(factures)
    } catch (error) {
      console.error("Erreur chargement factures:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les factures",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }
const [unGeneratedFactures, setUnGeneratedFactures] = useState<Facture[]>([])
  const handleGenerate = async () => {
    try {
      setIsGenerating(true)

      // Simuler une liste de factures (en production, récupérer depuis la DB)
      const factures = unGeneratedFactures // Pour l'instant, juste la facture courante

      let result: { content: string; filename: string }
      let mimeType: string

      switch (fileType) {
        case "cnam":
          result = await FileGenerator.generateCNAMFile(factures)
          mimeType = "text/plain"
          break
        case "csv":
          result = await FileGenerator.generateCSVFile(factures)
          mimeType = "text/csv"
          break
        case "json":
          result = await FileGenerator.generateJSONFile(factures)
          mimeType = "application/json"
          break
        default:
          throw new Error("Type de fichier non supporté")
      }

      // Télécharger le fichier
      FileGenerator.downloadFile(result.content, result.filename, mimeType)

      toast({
        title: "Succès",
        description: `Fichier ${result.filename} généré et téléchargé avec succès`,
      })

      setIsOpen(false)
    } catch (error) {
      console.error("Erreur génération:", error)
      toast({
        title: "Erreur",
        description: "Impossible de générer le fichier",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const getFileDescription = () => {
    switch (fileType) {
      case "cnam":
        return "Fichier de données au format CNAM officiel pour transmission électronique"
      case "csv":
        return "Fichier Excel/CSV pour analyse et archivage des données"
      case "json":
        return "Fichier de sauvegarde JSON pour backup et restauration"
      default:
        return ""
    }
  }

  const getFileIcon = () => {
    switch (fileType) {
      case "cnam":
        return <Database className="h-5 w-5" />
      case "csv":
        return <FileSpreadsheet className="h-5 w-5" />
      case "json":
        return <FileJson className="h-5 w-5" />
      default:
        return <FileText className="h-5 w-5" />
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="h-4 w-4 mr-2" />
          Générer
        </Button>
         
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
           Génération Fichier CNAM
          </DialogTitle>
           
        </DialogHeader>

        <div className="space-y-4">
          {isGenerating ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2">Chargement des factures...</span>
            </div>
          ) : (
            <>
              {unGeneratedFactures && unGeneratedFactures.length > 0 ? (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>{unGeneratedFactures.length} factures</strong> prêtes à être imprimées
                  </AlertDescription>
                </Alert>
              ) : (
                  <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Aucune facture en attente de génération. Toutes les factures ont déjà été générées.
                  </AlertDescription>
                </Alert>
              )}

              {isGenerating && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Génération en cours...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !unGeneratedFactures || unGeneratedFactures.length === 0}
                  className="flex-1"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {isGenerating ? "Génération..." : "Générer tout"}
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
