"use client"

import { useState, useRef, useEffect } from "react"
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { QrCode, Camera, CheckCircle, XCircle, Loader2, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { database, type Facture } from "@/lib/neon-database"

interface ParsedQRData {
  nom: string
  type: string
  numass: string
  cleass: string
  nomTuteur: string
  burreg: string
  annee: string
  numprc: string
  ddeb: string
  dfn: string
  nombreseance: number
  nombresemaine: number
}

export function QRScanner() {
  const { toast } = useToast()
  const videoRef = useRef<HTMLVideoElement>(null)
  const qrCodeReader = useRef<BrowserQRCodeReader | null>(null)
  const controlsRef = useRef<IScannerControls | null>(null)

  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [videoInputDevices, setVideoInputDevices] = useState<MediaDeviceInfo[]>([])
  const [currentDeviceIndex, setCurrentDeviceIndex] = useState(0)
  const [parsedData, setParsedData] = useState<ParsedQRData | null>(null)
  const [manualInput, setManualInput] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  // États du formulaire de facture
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
    generated: "0",
  })

  // Initialiser le numéro de facture au chargement
  useEffect(() => {
    const initFactureNumber = async () => {
      try {
        const nextNumber = await database.generateFactureNumber()
        setFormData((prev) => ({ ...prev, numfac: nextNumber }))
      } catch (error) {
        console.error("Erreur génération numéro facture:", error)
      }
    }
    initFactureNumber()
  }, [])

  // Initialiser le scanner QR
  useEffect(() => {
    qrCodeReader.current = new BrowserQRCodeReader();

    // Liste les caméras disponibles
    BrowserQRCodeReader.listVideoInputDevices()
      .then(devices => setVideoInputDevices(devices))
      .catch(err => console.error("Erreur lors de la détection des caméras :", err));
    
    return () => {
      controlsRef.current?.stop();
    };
  }, []);
const cameraNames = videoInputDevices
    .map((device, index) => `Camera ${index + 1}: ${device.label} - ${device.kind}`)  // Correction avec backticks pour l'interpolation
    .join("\n");

  // Affichage du toast si des caméras sont disponibles
  useEffect(() => {
    if (videoInputDevices.length > 0) {
      toast({
        title: "Liste des caméras disponibles",
        description: cameraNames,   // Variante d'information
      });
    } else {
      toast({
        title: "Aucune caméra disponible",
        description: "Veuillez connecter une caméra.",
        variant: "warning",  // Variante d'avertissement si aucune caméra n'est détectée
      });
    }
  }, [videoInputDevices, toast, cameraNames]);

  // Parser les données QR Code
  const parseQRCode = (qrText: string): ParsedQRData | null => {
    try {
      const parts = qrText.split(";")
      if (parts.length !== 12) {
        throw new Error(`Format QR Code invalide. Attendu 12 parties, reçu ${parts.length}`)
      }
      return {
        nom: parts[0]?.trim() || "",
        type: parts[1]?.trim() || "",
        numass: parts[2]?.trim() || "",
        cleass: parts[3]?.trim() || "",
        nomTuteur: parts[4]?.trim() || "",
        burreg: parts[5]?.trim() || "",
        annee: parts[6]?.trim() || "",
        numprc: parts[7]?.trim() || "",
        ddeb: parts[8]?.trim() || "",
        dfn: parts[9]?.trim() || "",
        nombreseance: Number.parseInt(parts[10]?.trim() || "0"),
        nombresemaine: Number.parseInt(parts[11]?.trim() || "0"),
      }
    } catch (error) {
      console.error("Erreur parsing QR Code:", error)
      return null
    }
  }

  // Remplir le formulaire avec les données parsées
  const fillFormWithParsedData = (data: ParsedQRData) => {
    const parseDate = (dateStr: string): Date => {
      if (!dateStr) return new Date()
      // Supposer format DD/MM/YYYY ou YYYY-MM-DD
      const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-")
      if (parts.length === 3) {
        if (dateStr.includes("/")) {
          // Format DD/MM/YYYY
          return new Date(Number.parseInt(parts[2]), Number.parseInt(parts[1]) - 1, Number.parseInt(parts[0]))
        } else {
          // Format YYYY-MM-DD
          return new Date(Number.parseInt(parts[0]), Number.parseInt(parts[1]) - 1, Number.parseInt(parts[2]))
        }
      }
      return new Date()
    }

    const ddeb = parseDate(data.ddeb)
    const dfn = parseDate(data.dfn)
    const nombreseance = data.nombreseance || 0
    const nombresemaine = data.nombresemaine || 0
    const puttc = 11.5 // Prix par défaut

    const nombre = nombreseance * nombresemaine
    const mntht = nombre * puttc
    const mnttva = mntht * 0.07
    const mnt = mntht + mnttva

    setFormData((prev) => ({
      ...prev,
      nom: data.nom,
      numass: data.numass,
      cleass: data.cleass,
      burreg: data.burreg,
      annprc: Number.parseInt(data.annee) || new Date().getFullYear(),
      numprc: data.numprc,
      ddeb,
      dfn,
      nombreseance,
      nombresemaine,
      nombre,
      puttc,
      mntht: Number.parseFloat(mntht.toFixed(3)),
      mnttva: Number.parseFloat(mnttva.toFixed(3)),
      mnt: Number.parseFloat(mnt.toFixed(3)),
      designation: `Séances de rééducation - ${data.type}${data.nomTuteur ? ` (Tuteur: ${data.nomTuteur})` : ""}`,
    }))
  }

  // Démarrer le scanner
  const startScan = async (deviceId?: string) => {
    //if (!videoRef.current) return
    setResult(null)
    setParsedData(null)
    setScanning(true)

    try {
      if (!qrCodeReader.current) {
        qrCodeReader.current = new BrowserQRCodeReader()
      }

     // controlsRef.current?.stop()
  await navigator.mediaDevices.getUserMedia({ video: true });

    const videoInputDevices = await BrowserQRCodeReader.listVideoInputDevices();

// Essaye de trouver la caméra arrière
const backCamera = videoInputDevices.find((device) =>
  device.label.toLowerCase().includes("back") || 
  device.label.toLowerCase().includes("rear") || 
  device.label.toLowerCase().includes("environment")
);
 
// Utilise la caméra arrière si disponible, sinon la première
const selectedDeviceId = backCamera?.deviceId || videoInputDevices[0]?.deviceId;
    if (videoInputDevices.length === 0) {
      throw new Error("Aucune caméra détectée");
    }

    const id = selectedDeviceId ?? videoInputDevices[currentDeviceIndex]?.deviceId;
    if (!id) {
      throw new Error("Aucune caméra valide sélectionnée");
    }
    
      controlsRef.current = await qrCodeReader.current.decodeFromVideoDevice(
        selectedDeviceId,
        videoRef.current,
        (result, error, controls) => {
          if (result) {
            const qrText = result.getText()
            setResult(qrText)
            controls.stop()
            setScanning(false)

            // Parser et traiter les données du QR code
            const parsed = parseQRCode(qrText)
            if (parsed) {
              setParsedData(parsed)
              fillFormWithParsedData(parsed)
              toast({
                title: "QR Code détecté",
                description: "Données extraites et formulaire rempli avec succès.",
              })
            } else {
              toast({
                title: "Erreur de parsing",
                description: "Format QR Code invalide.",
                variant: "destructive",
              })
            }
          }
        },
      )
    } catch (err) {
      console.error("Erreur de scan:", err)
      toast({
        title: "Erreur",
        description: "Impossible de démarrer le scan."+err,
        variant: "destructive",
      })
      setScanning(false)
    }
  }

  // Arrêter le scanner
  const stopScan = () => {
    controlsRef.current?.stop()
    setScanning(false)
  }

  // Changer de caméra
  const switchCamera = () => {
    if (videoInputDevices.length < 2) return

    // Calculer le prochain index de caméra
    const nextIndex = (currentDeviceIndex + 1) % videoInputDevices.length
    setCurrentDeviceIndex(nextIndex)

    if (scanning) {
      controlsRef.current?.stop()
      setTimeout(() => {
        startScan(videoInputDevices[nextIndex].deviceId)
      }, 300)
    }
  }

  // Traitement manuel des données
  const handleManualProcess = () => {
    if (!manualInput.trim()) return

    setIsProcessing(true)
    const parsed = parseQRCode(manualInput.trim())

    if (parsed) {
      setParsedData(parsed)
      fillFormWithParsedData(parsed)
      toast({
        title: "QR Code traité",
        description: "Données extraites et formulaire rempli avec succès.",
      })
    } else {
      toast({
        title: "Erreur de parsing",
        description: "Format QR Code invalide.",
        variant: "destructive",
      })
    }
    setIsProcessing(false)
  }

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

  // Créer la facture
  const handleCreateFacture = async () => {
    if (!formData.numfac || !formData.nom) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir au minimum le numéro de facture et le nom",
        variant: "destructive",
      })
      return
    }

    setIsProcessing(true)
    try {
      console.log("💾 Création de la facture:", formData.numfac)

      const savedFacture = await database.saveFacture(formData)

      if (savedFacture) {
        toast({
          title: "Succès",
          description: `Facture ${savedFacture.numfac} créée avec succès`,
        })

        // Réinitialiser le formulaire
        const nextNumber = await database.generateFactureNumber()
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
          generated: "0",
        })

        // Réinitialiser les données parsées
        setParsedData(null)
        setManualInput("")
        setResult(null)
      }
    } catch (error) {
      console.error("Erreur création facture:", error)
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de créer la facture",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  // Tester avec des données d'exemple
  const handleTestData = (testData: string) => {
    setResult(testData)
    const parsed = parseQRCode(testData)
    if (parsed) {
      setParsedData(parsed)
      fillFormWithParsedData(parsed)
      toast({
        title: "Données de test chargées",
        description: "Formulaire rempli avec les données de test.",
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Scanner QR Code */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" />
             Scanner QR Code
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Zone de scan */}
          <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: "16/9" }}>
            <video ref={videoRef} className="w-full h-full object-cover" muted autoPlay />

            {!scanning && !result && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="text-center">
                  <QrCode className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 mb-4">Scanner un code QR de facture</p>
                </div>
              </div>
            )}

            {result && (
              <div className="absolute bottom-4 left-4 right-4">
                <Badge variant="secondary" className="bg-green-500/90 text-white">
                  QR Code détecté
                </Badge>
              </div>
            )}
          </div>

          {/* Contrôles */}
          <div className="flex justify-center gap-2">
            <Button onClick={() => (scanning ? stopScan() : startScan())} className="flex items-center gap-2">
              {scanning ? (
                <>
                  <XCircle className="h-4 w-4" />
                  Arrêter le scan
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  Scanner un QR Code
                </>
              )}
            </Button>

            {videoInputDevices.length > 1 && (
              <Button onClick={switchCamera} variant="outline" className="flex items-center gap-2 bg-transparent">
                <Camera className="h-4 w-4" />
                Changer de caméra
              </Button>
            )}
          </div>

          
        </CardContent>
      </Card>

      {/* Données parsées */}
      {parsedData && (
        <Card className="bg-green-50 border-green-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-800">
              <CheckCircle className="h-5 w-5" />
              Données extraites du QR Code
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-green-600 font-medium">Patient</p>
                <p className="text-green-800">{parsedData.nom}</p>
                <Badge variant="outline" className="mt-1 border-green-300 text-green-700">
                  {parsedData.type}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">N° Assuré</p>
                <p className="text-green-800">
                  {parsedData.numass} - {parsedData.cleass}
                </p>
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">Bureau Régional</p>
                <p className="text-green-800">{parsedData.burreg}</p>
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">PEC</p>
                <p className="text-green-800">
                  {parsedData.annee} - {parsedData.numprc}
                </p>
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">Période</p>
                <p className="text-green-800">
                  {parsedData.ddeb} → {parsedData.dfn}
                </p>
              </div>
              <div>
                <p className="text-sm text-green-600 font-medium">Séances</p>
                <p className="text-green-800">
                  {parsedData.nombreseance} × {parsedData.nombresemaine} sem
                </p>
              </div>
            </div>

            {parsedData.nomTuteur && (
              <div>
                <p className="text-sm text-green-600 font-medium">Tuteur</p>
                <p className="text-green-800">{parsedData.nomTuteur}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Formulaire de facture */}
      {parsedData && (
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Facture générée automatiquement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>N° Facture</Label>
                <Input value={formData.numfac} disabled />
              </div>

              <div className="space-y-2">
                <Label>Date Facture</Label>
                <Input
                  type="date"
                  value={formData.datfac.toISOString().split("T")[0]}
                  onChange={(e) => handleInputChange("datfac", new Date(e.target.value))}
                />
              </div>

              <div className="space-y-2">
                <Label>Nom et Prénom</Label>
                <Input value={formData.nom} onChange={(e) => handleInputChange("nom", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>N° Assuré Social</Label>
                <Input value={formData.numass} onChange={(e) => handleInputChange("numass", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Clé</Label>
                <Input value={formData.cleass} onChange={(e) => handleInputChange("cleass", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Bureau Régional</Label>
                <Input value={formData.burreg} onChange={(e) => handleInputChange("burreg", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Année PEC</Label>
                <Input
                  type="number"
                  value={formData.annprc}
                  onChange={(e) => handleInputChange("annprc", Number.parseInt(e.target.value))}
                />
              </div>

              <div className="space-y-2">
                <Label>N° PEC</Label>
                <Input value={formData.numprc} onChange={(e) => handleInputChange("numprc", e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Date Début</Label>
                <Input
                  type="date"
                  value={formData.ddeb.toISOString().split("T")[0]}
                  onChange={(e) => handleInputChange("ddeb", new Date(e.target.value))}
                />
              </div>

              <div className="space-y-2">
                <Label>Date Fin</Label>
                <Input
                  type="date"
                  value={formData.dfn.toISOString().split("T")[0]}
                  onChange={(e) => handleInputChange("dfn", new Date(e.target.value))}
                />
              </div>

              <div className="space-y-2">
                <Label>Nombre de séances</Label>
                <Input
                  type="number"
                  value={formData.nombreseance}
                  onChange={(e) => handleInputChange("nombreseance", Number.parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <Label>Nombre de semaines</Label>
                <Input
                  type="number"
                  value={formData.nombresemaine}
                  onChange={(e) => handleInputChange("nombresemaine", Number.parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <Label>Prix Unitaire TTC</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={formData.puttc}
                  onChange={(e) => handleInputChange("puttc", Number.parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Désignation</Label>
              <Textarea
                value={formData.designation}
                onChange={(e) => handleInputChange("designation", e.target.value)}
                rows={2}
              />
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-blue-50 p-4 rounded-lg">
              <div className="text-center">
                <p className="text-sm text-blue-600">Total Séances</p>
                <p className="text-lg font-bold text-blue-800">{formData.nombre}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-blue-600">Montant HT</p>
                <p className="text-lg font-bold text-blue-800">{formData.mntht.toFixed(3)} DT</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-blue-600">TVA 7%</p>
                <p className="text-lg font-bold text-blue-800">{formData.mnttva.toFixed(3)} DT</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-blue-600">Total TTC</p>
                <p className="text-xl font-bold text-blue-600">{formData.mnt.toFixed(3)} DT</p>
              </div>
            </div>

            <Button onClick={handleCreateFacture} disabled={isProcessing} className="w-full" size="lg">
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Création en cours...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Créer la Facture
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
