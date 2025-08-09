export class PrintService {
  static async printAllFactures(factures: any[]): Promise<void> {
    console.log(`Impression de ${factures.length} factures`)

    for (const facture of factures) {
      await this.printFacture(facture)
    }
  }

  static async printFacture(facture: any): Promise<void> {
    const printContent = this.generateFactureHTML(facture)

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
    }
  }

  static async printBordereau(bordereauData: any): Promise<void> {
    const printContent = this.generateBordereauHTML(bordereauData)

    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(printContent)
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
    }
  }

  private static generateFactureHTML(facture: any): string {
    const formatDate = (date: Date) => {
      return new Date(date).toLocaleDateString("fr-FR")
    }

    const convertirEnLettres = (montant: number): string => {
      if (montant === 0) return "zéro"
      const entier = Math.floor(montant)
      const millimes = Math.round((montant - entier) * 1000)
      let resultat = ""
      if (entier > 0) resultat += `${entier} dinars`
      if (millimes > 0) resultat += ` et ${millimes} millimes`
      return resultat
    }

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Facture ${facture.numfac}</title>
    <style>
        @page { 
            size: A4; 
            margin: 15mm; 
        }
        body { 
            font-family: Arial, sans-serif; 
            font-size: 11px; 
            line-height: 1.3; 
            margin: 0; 
            padding: 0; 
            color: #333;
        }
        .header { 
            text-align: center; 
            border-bottom: 3px solid #0066cc; 
            padding-bottom: 20px; 
            margin-bottom: 25px; 
        }
        .header h1 { 
            color: #0066cc; 
            font-size: 24px; 
            margin: 0 0 10px 0; 
            font-weight: bold;
        }
        .header .subtitle { 
            color: #666; 
            font-size: 14px; 
            margin: 5px 0; 
        }
        .facture-number {
            background: #f0f8ff;
            padding: 10px;
            border-radius: 5px;
            margin: 20px 0;
            text-align: center;
            border: 1px solid #0066cc;
        }
        .facture-number h2 {
            color: #0066cc;
            margin: 0;
            font-size: 18px;
        }
        .info-row { 
            display: flex; 
            justify-content: space-between; 
            margin-bottom: 20px; 
        }
        .info-row div {
            flex: 1;
        }
        .patient-box { 
            background: #f8f9fa; 
            padding: 15px; 
            border-radius: 5px; 
            margin-bottom: 20px; 
            border-left: 4px solid #0066cc;
        }
        .patient-box h3 {
            margin: 0 0 10px 0; 
            color: #0066cc; 
            font-size: 14px;
        }
        .details-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-bottom: 20px; 
            border: 2px solid #0066cc;
        }
        .details-table th, .details-table td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left; 
        }
        .details-table th { 
            background-color: #0066cc; 
            color: white; 
            font-size: 10px; 
            font-weight: bold;
        }
        .details-table td {
            font-size: 11px;
        }
        .total-box { 
            background: #f8f9fa; 
            padding: 15px; 
            border-radius: 5px; 
            margin-bottom: 20px; 
            border: 1px solid #ddd;
        }
        .total-row {
            display: flex; 
            justify-content: space-between; 
            margin-bottom: 8px;
        }
        .total-final {
            font-size: 16px; 
            font-weight: bold; 
            color: #0066cc;
            border-top: 2px solid #0066cc;
            padding-top: 8px;
        }
        .montant-lettres { 
            background: #e3f2fd; 
            padding: 12px; 
            border-left: 4px solid #0066cc; 
            font-style: italic; 
            margin-bottom: 20px; 
            border-radius: 0 5px 5px 0;
        }
        .footer { 
            text-align: center; 
            font-size: 9px; 
            color: #666; 
            border-top: 1px solid #ddd; 
            padding-top: 15px; 
            margin-top: 30px; 
        }
        .signature-section {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
        }
        .signature-box {
            width: 200px;
            height: 80px;
            border: 1px solid #ddd;
            text-align: center;
            padding-top: 60px;
            font-size: 10px;
            color: #666;
        }
        @media print { 
            body { print-color-adjust: exact; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>CAISSE NATIONALE D'ASSURANCE MALADIE</h1>
        <div class="subtitle">République Tunisienne</div>
        <div class="subtitle">Ministère de la Santé</div>
    </div>

    <div class="facture-number">
        <h2>FACTURE N° ${facture.numfac}</h2>
        <div>Date: ${formatDate(facture.datfac)}</div>
    </div>

    <div class="info-row">
        <div>
            <strong>Bureau Régional:</strong> ${facture.burreg}<br>
            <strong>Année:</strong> ${facture.annee}<br>
            <strong>Date de début:</strong> ${formatDate(facture.ddeb)}
        </div>
        <div style="text-align: right;">
            <strong>Année PEC:</strong> ${facture.annprc}<br>
            <strong>N° PEC:</strong> ${facture.numprc}<br>
            <strong>Date de fin:</strong> ${formatDate(facture.dfn)}
        </div>
    </div>

    <div class="patient-box">
        <h3>INFORMATIONS PATIENT</h3>
        <strong>Nom et Prénom:</strong> ${facture.nom}<br>
        <strong>N° Assuré Social:</strong> ${facture.numass}<br>
        <strong>Clé:</strong> ${facture.cleass}
    </div>

    <table class="details-table">
        <thead>
            <tr>
                <th style="width: 40%;">DÉSIGNATION</th>
                <th style="width: 12%;">NB SÉANCES</th>
                <th style="width: 12%;">NB SEMAINES</th>
                <th style="width: 10%;">TOTAL</th>
                <th style="width: 13%;">PU TTC</th>
                <th style="width: 13%;">MONTANT TTC</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>${facture.designation || "Prestation de kinésithérapie"}</td>
                <td style="text-align: center;">${facture.nombreseance}</td>
                <td style="text-align: center;">${facture.nombresemaine}</td>
                <td style="text-align: center; font-weight: bold;">${facture.nombre}</td>
                <td style="text-align: right;">${facture.puttc.toFixed(3)} DT</td>
                <td style="text-align: right; font-weight: bold;">${facture.mnt.toFixed(3)} DT</td>
            </tr>
        </tbody>
    </table>

    <div class="total-box">
        <div class="total-row">
            <span><strong>Total HT:</strong></span>
            <span>${facture.mntht.toFixed(3)} DT</span>
        </div>
        <div class="total-row">
            <span><strong>TVA (7%):</strong></span>
            <span>${facture.mnttva.toFixed(3)} DT</span>
        </div>
        <div class="total-row total-final">
            <span>TOTAL TTC:</span>
            <span>${facture.mnt.toFixed(3)} DT</span>
        </div>
    </div>

    <div class="montant-lettres">
        <strong>Montant en lettres:</strong> ${convertirEnLettres(facture.mnt)}
    </div>

    <div class="signature-section">
        <div>
            <div><strong>Signature du Patient</strong></div>
            <div class="signature-box">Signature et date</div>
        </div>
        <div>
            <div><strong>Cachet et Signature du Praticien</strong></div>
            <div class="signature-box">Cachet et signature</div>
        </div>
    </div>

    <div class="footer">
        <p><strong>CNAM - Caisse Nationale d'Assurance Maladie</strong></p>
        <p>Document généré automatiquement le ${formatDate(new Date())}</p>
        <p>Cette facture est valable uniquement avec signature et cachet</p>
        ${facture.id ? `<p style="font-size: 8px;">Référence système: ${facture.id}</p>` : ""}
    </div>
</body>
</html>`
  }

  private static generateBordereauHTML(bordereau: any): string {
    const formatDate = (date: Date) => {
      return new Date(date).toLocaleDateString("fr-FR")
    }

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bordereau ${bordereau.numero}</title>
    <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: Arial, sans-serif; margin: 0; padding: 0; font-size: 11px; }
        .header { text-align: center; border-bottom: 3px solid #0066cc; padding-bottom: 20px; margin-bottom: 25px; }
        .header h1 { color: #0066cc; font-size: 24px; margin: 0; }
        .header .subtitle { color: #666; font-size: 14px; margin: 5px 0; }
        .bordereau-info { background: #f0f8ff; padding: 15px; border-radius: 5px; margin-bottom: 20px; border: 1px solid #0066cc; }
        .summary-stats { display: flex; justify-content: space-around; margin-bottom: 20px; }
        .stat-box { text-align: center; padding: 10px; background: #f8f9fa; border-radius: 5px; }
        .stat-number { font-size: 18px; font-weight: bold; color: #0066cc; }
        .factures-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border: 2px solid #0066cc; }
        .factures-table th, .factures-table td { border: 1px solid #ddd; padding: 6px; text-align: left; }
        .factures-table th { background-color: #0066cc; color: white; font-size: 10px; }
        .total-section { background: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; border: 2px solid #0066cc; }
        .total-final { font-size: 18px; font-weight: bold; color: #0066cc; text-align: center; }
        .footer { text-align: center; font-size: 9px; color: #666; border-top: 1px solid #ddd; padding-top: 15px; margin-top: 30px; }
        @media print { body { print-color-adjust: exact; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>CAISSE NATIONALE D'ASSURANCE MALADIE</h1>
        <div class="subtitle">République Tunisienne</div>
        <h2 style="color: #0066cc; margin-top: 15px;">BORDEREAU DE FACTURES</h2>
    </div>

    <div class="bordereau-info">
        <div style="display: flex; justify-content: space-between;">
            <div>
                <strong>Bordereau N°:</strong> ${bordereau.numero}<br>
                <strong>Année:</strong> ${bordereau.annee}
            </div>
            <div style="text-align: right;">
                <strong>Date de génération:</strong> ${formatDate(bordereau.dateGeneration)}<br>
                <strong>Nombre de factures:</strong> ${bordereau.factures.length}
            </div>
        </div>
    </div>

    <div class="summary-stats">
        <div class="stat-box">
            <div class="stat-number">${bordereau.factures.length}</div>
            <div>Factures</div>
        </div>
        <div class="stat-box">
            <div class="stat-number">${bordereau.totalGeneral.toFixed(3)}</div>
            <div>Total (DT)</div>
        </div>
        <div class="stat-box">
            <div class="stat-number">${bordereau.annee}</div>
            <div>Année</div>
        </div>
    </div>

    <table class="factures-table">
        <thead>
            <tr>
                <th style="width: 8%;">N°</th>
                <th style="width: 15%;">N° FACTURE</th>
                <th style="width: 35%;">PATIENT</th>
                <th style="width: 12%;">DATE</th>
                <th style="width: 15%;">MONTANT TTC</th>
                <th style="width: 15%;">STATUT</th>
            </tr>
        </thead>
        <tbody>
            ${bordereau.factures
              .map(
                (f: any, index: number) => `
            <tr style="${index % 2 === 0 ? "background-color: #f9f9f9;" : ""}">
                <td style="text-align: center;">${index + 1}</td>
                <td style="font-weight: bold;">${f.numfac}</td>
                <td>${f.nom}</td>
                <td style="text-align: center;">${formatDate(f.datfac)}</td>
                <td style="text-align: right; font-weight: bold;">${f.montant.toFixed(3)} DT</td>
                <td style="text-align: center; color: #0066cc;">Validé</td>
            </tr>
            `,
              )
              .join("")}
        </tbody>
    </table>

    <div class="total-section">
        <div class="total-final">
            TOTAL GÉNÉRAL: ${bordereau.totalGeneral.toFixed(3)} DT
        </div>
        <div style="margin-top: 10px; text-align: center; font-size: 12px; color: #666;">
            Nombre total de factures incluses: ${bordereau.factures.length}
        </div>
    </div>

    <div style="margin-top: 40px; display: flex; justify-content: space-between;">
        <div style="text-align: center;">
            <div><strong>Établi par</strong></div>
            <div style="width: 150px; height: 60px; border: 1px solid #ddd; margin-top: 10px; display: flex; align-items: end; justify-content: center; padding-bottom: 5px; font-size: 9px;">Signature et cachet</div>
        </div>
        <div style="text-align: center;">
            <div><strong>Vérifié par</strong></div>
            <div style="width: 150px; height: 60px; border: 1px solid #ddd; margin-top: 10px; display: flex; align-items: end; justify-content: center; padding-bottom: 5px; font-size: 9px;">Signature et cachet</div>
        </div>
        <div style="text-align: center;">
            <div><strong>Approuvé par</strong></div>
            <div style="width: 150px; height: 60px; border: 1px solid #ddd; margin-top: 10px; display: flex; align-items: end; justify-content: center; padding-bottom: 5px; font-size: 9px;">Signature et cachet</div>
        </div>
    </div>

    <div class="footer">
        <p><strong>CNAM - Caisse Nationale d'Assurance Maladie</strong></p>
        <p>Bordereau généré automatiquement le ${formatDate(new Date())}</p>
        <p>Ce document récapitule les factures validées pour la période concernée</p>
    </div>
</body>
</html>`
  }
}
