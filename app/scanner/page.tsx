import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QRScanner } from '@/qr-scanner'

export default function ScannerPage() {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
      <CardHeader>
        <CardTitle>Scanner un code QR</CardTitle>
      </CardHeader>
      <CardContent>
        <QRScanner />
      </CardContent>
    </Card>
  )
}
