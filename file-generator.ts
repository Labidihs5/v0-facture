"use client"

import type { Facture } from "./database"

export class FileGenerator {
  static async generateCSV(factures: Facture[]): Promise<string> {
    const headers = [
      "ID",
      "Numéro Facture",
      "Nom",
      "Désignation",
      "Nombre Séances",
      "Nombre Semaines",
      "Total Séances",
      "Prix Unitaire TTC",
      "Montant HT",
      "TVA",
      "Montant TTC",
      "N° Associé Social",
      "Année PEC",
      "N° PEC",
      "Bureau",
      "Clé",
      "Date Facture",
      "Date Début",
      "Date Fin",
      "Statut",
      "Généré",
      "Date Création",
    ]

    const csvContent = [
      headers.join(","),
      ...factures.map((facture) =>
        [
          facture.id || "",
          facture.numfac,
          `"${facture.nom.replace(/"/g, '""')}"`,
          `"${facture.designation.replace(/"/g, '""')}"`,
          facture.nombreseance,
          facture.nombresemaine,
          facture.nombre,
          facture.puttc.toFixed(3),
          facture.mntht.toFixed(3),
          facture.mnttva.toFixed(3),
          facture.mnt.toFixed(3),
          facture.numass,
          facture.annprc,
          facture.numprc,
          facture.burreg,
          facture.cleass,
          facture.datfac.toISOString().split("T")[0],
          facture.ddeb.toISOString().split("T")[0],
          facture.dfn.toISOString().split("T")[0],
          facture.ind === "0" ? "Actif" : "Supprimé",
          facture.generated === "0" ? "Non généré" : "Généré",
          facture.dateCreation.toISOString(),
        ].join(","),
      ),
    ].join("\n")

    return csvContent
  }

  static async generateExcel(factures: Facture[]): Promise<Blob> {
    // Simulation d'un export Excel simple (en réalité, on utiliserait une bibliothèque comme xlsx)
    const csvContent = await this.generateCSV(factures)
    return new Blob([csvContent], { type: "application/vnd.ms-excel" })
  }

  static async generatePDF(factures: Facture[]): Promise<Blob> {
    // Simulation d'un export PDF (en réalité, on utiliserait une bibliothèque comme jsPDF)
    const htmlContent = this.generateHTMLReport(factures)
    return new Blob([htmlContent], { type: "application/pdf" })
  }

  private static generateHTMLReport(factures: Facture[]): string {
    const totalMontant = factures.reduce((sum, f) => sum + f.mnt, 0)
    const facturesGenerees = factures.filter((f) => f.generated === "1").length
    const facturesNonGenerees = factures.filter((f) => f.generated === "0").length

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Rapport Factures CNAM</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
          .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; text-align: center; }
          .stat-value { font-size: 24px; font-weight: bold; color: #2563eb; }
          .stat-label { color: #666; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f8fafc; }
          .montant { text-align: right; }
          .status-active { color: #059669; }
          .status-generated { color: #2563eb; }
          .status-pending { color: #d97706; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Rapport des Factures CNAM</h1>
          <p>Généré le ${new Date().toLocaleString("fr-FR")}</p>
        </div>

        <div class="stats">
          <div class="stat-card">
            <div class="stat-value">${factures.length}</div>
            <div class="stat-label">Total Factures</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${facturesGenerees}</div>
            <div class="stat-label">Factures Générées</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${facturesNonGenerees}</div>
            <div class="stat-label">Non Générées</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${totalMontant.toFixed(3)} DT</div>
            <div class="stat-label">Montant Total</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>N° Facture</th>
              <th>Nom Patient</th>
              <th>Date</th>
              <th>Séances</th>
              <th>Montant TTC</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            ${factures
              .map(
                (facture) => `
              <tr>
                <td>${facture.numfac}</td>
                <td>${facture.nom}</td>
                <td>${facture.datfac.toLocaleDateString("fr-FR")}</td>
                <td>${facture.nombre}</td>
                <td class="montant">${facture.mnt.toFixed(3)} DT</td>
                <td class="${facture.generated === "0" ? "status-pending" : "status-generated"}">
                  ${facture.generated === "0" ? "Non généré" : "Généré"}
                </td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
      </body>
      </html>
    `
  }

  static downloadFile(content: string | Blob, filename: string, mimeType: string): void {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }
}
