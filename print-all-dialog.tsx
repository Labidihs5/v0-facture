"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Printer, FileText, CheckCircle, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { database, type Facture } from "@/lib/database"

export function PrintAllDialog() {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isPrinting, setIsPrinting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [unGeneratedFactures, setUnGeneratedFactures] = useState<Facture[]>([])

  // Charger les factures non générées
  const loadUnGeneratedFactures = async () => {
    setIsLoading(true)
    try {
      const factures = await database.getFacturesNonGenerees()
      setUnGeneratedFactures(factures || [])
    } catch (error) {
      console.error("Erreur chargement factures:", error)
      toast({
        title: "Erreur",
        description: "Impossible de charger les factures non générées",
        variant: "destructive",
      })
      setUnGeneratedFactures([])
    } finally {
      setIsLoading(false)
    }
  }

  // Charger les factures à l'ouverture du dialog
  useEffect(() => {
    if (isOpen) {
      loadUnGeneratedFactures()
    }
  }, [isOpen])

  // Générer le HTML d'une facture
  const generateFactureHTML = (facture: Facture, isLast = false): string => {
    const formatDate = (date: Date): string => {
      return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    }

    const pageBreakStyle = isLast ? "" : "page-break-after: always;"

    return `
      <div class="facture-page" style="${pageBreakStyle}">
        <div class="facture-header">
          <div class="facture-info">
            <div class="facture-date">${formatDate(new Date())}</div>
            <div class="facture-number">Facture ${facture.numfac}</div>
          </div>
          <div class="facture-title">
            <h1>FACTURE CNAM</h1>
            <h2>N° ${facture.numfac}</h2>
            <div class="facture-date-line">Date: ${formatDate(facture.datfac)}</div>
          </div>
        </div>

        <div class="facture-content">
          <div class="facture-sections">
            <div class="section patient-info">
              <h3>Informations Patient</h3>
              <div class="info-grid">
                <div><strong>Nom:</strong> ${facture.nom}</div>
                <div><strong>N° Assuré:</strong> ${facture.numass}</div>
                <div><strong>Clé:</strong> ${facture.cleass}</div>
                <div><strong>Bureau:</strong> ${facture.burreg}</div>
              </div>
            </div>

            <div class="section pec-info">
              <h3>Informations PEC</h3>
              <div class="info-grid">
                <div><strong>Année PEC:</strong> ${facture.annprc}</div>
                <div><strong>N° PEC:</strong> ${facture.numprc}</div>
                <div><strong>Période:</strong> ${formatDate(facture.ddeb)} - ${formatDate(facture.dfn)}</div>
              </div>
            </div>
          </div>

          <div class="prestation-details">
            <h3>Détails de la prestation</h3>
            <div class="prestation-info">
              <div><strong>Désignation:</strong></div>
              <div class="designation">${facture.designation}</div>
              <div class="prestation-grid">
                <div><strong>Nombre de séances:</strong> ${facture.nombreseance}</div>
                <div><strong>Nombre de semaines:</strong> ${facture.nombresemaine}</div>
                <div><strong>Total séances:</strong> ${facture.nombre}</div>
                <div><strong>Prix unitaire TTC:</strong> ${facture.puttc.toFixed(3)} DT</div>
              </div>
            </div>
          </div>

          <div class="montants">
            <div class="montant-line">
              <span>Montant HT:</span>
              <span>${facture.mntht.toFixed(3)} DT</span>
            </div>
            <div class="montant-line">
              <span>TVA 7%:</span>
              <span>${facture.mnttva.toFixed(3)} DT</span>
            </div>
            <div class="montant-total">
              <span><strong>Total TTC:</strong></span>
              <span><strong>${facture.mnt.toFixed(3)} DT</strong></span>
            </div>
          </div>

          <div class="montant-lettres">
            <strong>Montant en lettres:</strong> ${facture.montantEnLettres.toUpperCase()}
          </div>
        </div>

        <div class="facture-footer">
          <div class="footer-info">
            <div>about:blank</div>
            <div class="page-number">1/1</div>
          </div>
        </div>
      </div>
    `
  }

  // Imprimer toutes les factures
  const handlePrintAll = async () => {
    if (!unGeneratedFactures || unGeneratedFactures.length === 0) {
      toast({
        title: "Aucune facture",
        description: "Aucune facture non générée à imprimer",
        variant: "destructive",
      })
      return
    }

    setIsPrinting(true)
    setProgress(0)

    try {
      console.log("🖨️ Début impression de", unGeneratedFactures.length, "factures")

      // Étape 1: Préparation du document (20%)
      setProgress(20)
      await new Promise((resolve) => setTimeout(resolve, 500))

      // Étape 2: Génération du HTML (60%)
      setProgress(60)
      const facturesHTML = unGeneratedFactures
        .map((facture, index) => generateFactureHTML(facture, index === unGeneratedFactures.length - 1))
        .join("")

      const printHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Factures CNAM</title>
          <style>
            @page {
              size: A4;
              margin: 15mm;
            }
            
            @media print {
              body { margin: 0; }
              .facture-page { 
                width: 100%;
                height: 100vh;
                display: flex;
                flex-direction: column;
              }
            }
            
            body {
              font-family: Arial, sans-serif;
              font-size: 12px;
              line-height: 1.4;
              color: #000;
              margin: 0;
              padding: 0;
            }
            
            .facture-page {
              width: 210mm;
              min-height: 297mm;
              padding: 15mm;
              box-sizing: border-box;
              background: white;
              display: flex;
              flex-direction: column;
            }
            
            .facture-header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 30px;
              border-bottom: 2px solid #000;
              padding-bottom: 15px;
            }
            
            .facture-info {
              font-size: 10px;
              text-align: left;
            }
            
            .facture-title {
              text-align: center;
              flex-grow: 1;
            }
            
            .facture-title h1 {
              font-size: 24px;
              font-weight: bold;
              margin: 0 0 10px 0;
            }
            
            .facture-title h2 {
              font-size: 18px;
              font-weight: bold;
              margin: 0 0 10px 0;
            }
            
            .facture-date-line {
              font-size: 12px;
              margin-top: 10px;
            }
            
            .facture-content {
              flex-grow: 1;
            }
            
            .facture-sections {
              display: flex;
              gap: 20px;
              margin-bottom: 25px;
            }
            
            .section {
              flex: 1;
              border: 1px solid #ccc;
              padding: 15px;
              border-radius: 5px;
            }
            
            .section h3 {
              font-size: 14px;
              font-weight: bold;
              margin: 0 0 15px 0;
              text-align: center;
              background: #f5f5f5;
              padding: 8px;
              margin: -15px -15px 15px -15px;
            }
            
            .info-grid {
              display: grid;
              gap: 8px;
            }
            
            .info-grid div {
              padding: 4px 0;
            }
            
            .prestation-details {
              margin-bottom: 25px;
            }
            
            .prestation-details h3 {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 15px;
              text-align: center;
            }
            
            .designation {
              background: #f9f9f9;
              padding: 10px;
              border: 1px solid #ddd;
              margin: 10px 0;
              min-height: 40px;
            }
            
            .prestation-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              margin-top: 15px;
            }
            
            .montants {
              border: 2px solid #000;
              padding: 15px;
              margin-bottom: 20px;
              background: #f9f9f9;
            }
            
            .montant-line {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              border-bottom: 1px solid #ccc;
            }
            
            .montant-total {
              display: flex;
              justify-content: space-between;
              padding: 10px 0;
              font-size: 16px;
              border-top: 2px solid #000;
              margin-top: 10px;
            }
            
            .montant-lettres {
              background: #f0f0f0;
              padding: 15px;
              border: 1px solid #ccc;
              margin-bottom: 20px;
              font-size: 11px;
              text-align: center;
            }
            
            .facture-footer {
              margin-top: auto;
              border-top: 1px solid #ccc;
              padding-top: 10px;
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              color: #666;
            }
          </style>
        </head>
        <body>
          ${facturesHTML}
        </body>
        </html>
      `

      // Étape 3: Ouverture de la fenêtre d'impression (80%)
      setProgress(80)
      await new Promise((resolve) => setTimeout(resolve, 300))

      const printWindow = window.open("", "_blank")
      if (!printWindow) {
        throw new Error("Impossible d'ouvrir la fenêtre d'impression")
      }

      printWindow.document.write(printHTML)
      printWindow.document.close()

      // Attendre que le document soit chargé
      await new Promise((resolve) => {
        printWindow.onload = resolve
        setTimeout(resolve, 1000) // Fallback
      })

      // Étape 4: Lancement de l'impression (90%)
      setProgress(90)
      printWindow.print()

      // Étape 5: Marquage des factures comme générées (100%)
      setProgress(95)
      const factureIds = unGeneratedFactures.map((f) => String(f.id)).filter(Boolean)
      await database.marquerFacturesCommeGenerees(factureIds)

      setProgress(100)

      toast({
        title: "Impression réussie",
        description: `${unGeneratedFactures.length} factures imprimées et marquées comme générées`,
      })

      // Fermer la fenêtre d'impression après un délai
      setTimeout(() => {
        printWindow.close()
      }, 2000)

      // Recharger les factures
      await loadUnGeneratedFactures()
      setIsOpen(false)
    } catch (error) {
      console.error("Erreur impression:", error)
      toast({
        title: "Erreur d'impression",
        description: error instanceof Error ? error.message : "Erreur inconnue lors de l'impression",
        variant: "destructive",
      })
    } finally {
      setIsPrinting(false)
      setProgress(0)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Printer className="h-4 w-4 mr-2" />
          Imprimer tout
        </Button>
         
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Impression groupée
          </DialogTitle>
          <DialogDescription>Imprimer toutes les factures non générées en une seule fois</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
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
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>Aucune facture non générée trouvée</AlertDescription>
                </Alert>
              )}

              {isPrinting && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Impression en cours...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handlePrintAll}
                  disabled={isPrinting || !unGeneratedFactures || unGeneratedFactures.length === 0}
                  className="flex-1"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  {isPrinting ? "Impression..." : "Imprimer tout"}
                </Button>
                <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isPrinting}>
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
