"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Edit, Save } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { database, type Facture } from "@/lib/neon-database"

interface EditFactureDialogProps {
  facture: Facture
  onFactureUpdated: () => void
}

export function EditFactureDialog({ facture, onFactureUpdated }: EditFactureDialogProps) {
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState<Omit<Facture, "id">>({
    numfac: facture.numfac,
    datfac: facture.datfac,
    nom: facture.nom,
    numass: facture.numass,
    cleass: facture.cleass,
    burreg: facture.burreg,
    annee: facture.annee,
    annprc: facture.annprc,
    numprc: facture.numprc,
    ddeb: facture.ddeb,
    dfn: facture.dfn,
    designation: facture.designation,
    nombreseance: facture.nombreseance,
    nombresemaine: facture.nombresemaine,
    nombre: facture.nombre,
    puttc: facture.puttc,
    mntht: facture.mntht,
    mnttva: facture.mnttva,
    mnt: facture.mnt,
    generated: facture.generated,
  })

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

  const handleSave = async () => {
    if (!formData.numfac || !formData.nom) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir au minimum le numéro de facture et le nom",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)

    try {
      if (facture.id) {
        await database.updateFacture(facture.id, formData)

        toast({
          title: "Facture modifiée",
          description: `Facture ${formData.numfac} mise à jour avec succès`,
        })

        setIsOpen(false)
        onFactureUpdated()
      }
    } catch (error) {
      console.error("Erreur modification facture:", error)
      toast({
        title: "Erreur",
        description: "Impossible de modifier la facture",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Edit className="h-4 w-4 mr-1" />
          Modifier
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier la Facture</DialogTitle>
          <DialogDescription>Modification de la facture {facture.numfac}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="numfac">N° Facture *</Label>
              <Input
                id="numfac"
                value={formData.numfac}
                onChange={(e) => handleInputChange("numfac", e.target.value)}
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
              <Input id="nom" value={formData.nom} onChange={(e) => handleInputChange("nom", e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="numass">N° Assuré Social</Label>
              <Input
                id="numass"
                value={formData.numass}
                onChange={(e) => handleInputChange("numass", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cleass">Clé</Label>
              <Input
                id="cleass"
                value={formData.cleass}
                onChange={(e) => handleInputChange("cleass", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="burreg">Bureau Régional</Label>
              <Input
                id="burreg"
                value={formData.burreg}
                onChange={(e) => handleInputChange("burreg", e.target.value)}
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

          <Button onClick={handleSave} disabled={isSaving} className="w-full" size="lg">
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Sauvegarde..." : "Sauvegarder les modifications"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
