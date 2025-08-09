import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DatabaseManager } from '@/database-manager'
import { Database } from 'lucide-react'

export default function DatabasePage() {
  return (
    <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Gestion de la base de données
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DatabaseManager />
      </CardContent>
    </Card>
  )
}
