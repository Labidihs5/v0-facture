import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Boxes } from 'lucide-react'

export default function LotsPage() {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Boxes className="h-5 w-5" />
          Gestion des lots
        </CardTitle>
      </CardHeader>
      <CardContent className="text-gray-700">
        Cette page est prête. Si vous avez un composant de gestion des lots, je peux l’intégrer ici.
      </CardContent>
    </Card>
  )
}
