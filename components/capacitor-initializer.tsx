'use client'

import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar } from '@capacitor/status-bar'
import { App } from '@capacitor/app'
import { CapacitorService } from '@/lib/capacitor-service'

export function CapacitorInitializer() {
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    const initializeCapacitor = async () => {
      try {
        console.log('🚀 Initialisation de Capacitor...')
        
        if (Capacitor.isNativePlatform()) {
          console.log('📱 Plateforme native détectée:', Capacitor.getPlatform())

          // Configuration de la barre de statut
          await StatusBar.setStyle({ style: 'DEFAULT' })
          await StatusBar.setBackgroundColor({ color: '#3b82f6' })
          console.log('✅ Barre de statut configurée')

          // Masquer le splash screen
          await SplashScreen.hide()
          console.log('✅ Splash screen masqué')

          // Gérer le bouton retour Android
          App.addListener('backButton', ({ canGoBack }) => {
            console.log('🔙 Bouton retour pressé, canGoBack:', canGoBack)
            if (!canGoBack) {
              App.exitApp()
            } else {
              window.history.back()
            }
          })

          // Gérer la pause/reprise de l'application
          App.addListener('appStateChange', ({ isActive }) => {
            console.log('📱 État de l\'application changé:', isActive ? 'active' : 'inactive')
          })

          // Gérer les liens profonds
          App.addListener('appUrlOpen', (event) => {
            console.log('🔗 Lien profond ouvert:', event.url)
          })

          console.log('✅ Listeners configurés')
        } else {
          console.log('🌐 Plateforme web détectée')
        }

        // Initialiser les services personnalisés
        const platformInfo = CapacitorService.getPlatformInfo()
        console.log('📊 Informations de la plateforme:', platformInfo)

        setIsInitialized(true)
        console.log('✅ Capacitor initialisé avec succès')

      } catch (error) {
        console.error('❌ Erreur lors de l\'initialisation de Capacitor:', error)
        setIsInitialized(true) // Continuer même en cas d'erreur
      }
    }

    initializeCapacitor()

    // Nettoyage lors du démontage du composant
    return () => {
      if (Capacitor.isNativePlatform()) {
        App.removeAllListeners()
      }
    }
  }, [])

  // Composant invisible - ne rend rien
  return null
}

// Hook personnalisé pour vérifier si Capacitor est initialisé
export function useCapacitor() {
  const [isReady, setIsReady] = useState(false)
  const [platform, setPlatform] = useState<string>('web')

  useEffect(() => {
    const checkCapacitor = () => {
      const platformInfo = CapacitorService.getPlatformInfo()
      setPlatform(platformInfo.platform)
      setIsReady(true)
    }

    checkCapacitor()
  }, [])

  return {
    isReady,
    platform,
    isNative: platform !== 'web',
    isWeb: platform === 'web'
  }
}
