import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NeonConfig } from '@/neon-config'
import { Settings } from 'lucide-react'

export default function ConfigPage() {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Configuration Neon Database
        </CardTitle>
      </CardHeader>
      <CardContent>
        <NeonConfig onConfigurationComplete={() => { /* no-op for page context */ }} />
      </CardContent>
    </Card>
  )
}
