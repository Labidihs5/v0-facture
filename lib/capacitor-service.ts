import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { StatusBar, Style } from '@capacitor/status-bar'
import { Preferences } from '@capacitor/preferences'

export class CapacitorService {
  /**
   * Vérifie si l'application s'exécute sur une plateforme native
   */
  static isNative(): boolean {
    return Capacitor.isNativePlatform()
  }

  /**
   * Obtient des informations sur la plateforme
   */
  static getPlatformInfo() {
    return {
      platform: Capacitor.getPlatform(),
      isNative: this.isNative(),
      isWeb: !this.isNative()
    }
  }

  /**
   * Prend une photo avec la caméra
   */
  static async takePicture(): Promise<string | null> {
    try {
      if (!this.isNative()) {
        console.warn('Caméra non disponible en mode web')
        return null
      }

      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        width: 1024,
        height: 1024
      })

      return image.dataUrl || null
    } catch (error) {
      console.error('Erreur lors de la prise de photo:', error)
      return null
    }
  }

  /**
   * Sauvegarde un fichier sur l'appareil
   */
  static async saveFile(fileName: string, data: string, mimeType: string = 'application/pdf'): Promise<boolean> {
    try {
      if (!this.isNative()) {
        // Fallback pour le web
        const blob = new Blob([data], { type: mimeType })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        return true
      }

      await Filesystem.writeFile({
        path: fileName,
        data: data,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      })

      console.log(`Fichier sauvegardé: ${fileName}`)
      return true
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error)
      return false
    }
  }

  /**
   * Lit un fichier depuis l'appareil
   */
  static async readFile(fileName: string): Promise<string | null> {
    try {
      if (!this.isNative()) {
        console.warn('Lecture de fichier non disponible en mode web')
        return null
      }

      const result = await Filesystem.readFile({
        path: fileName,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      })

      return result.data as string
    } catch (error) {
      console.error('Erreur lors de la lecture du fichier:', error)
      return null
    }
  }

  /**
   * Partage du contenu
   */
  static async shareContent(title: string, text: string, url?: string): Promise<boolean> {
    try {
      if (!this.isNative()) {
        // Fallback pour le web
        if (navigator.share) {
          await navigator.share({ title, text, url })
          return true
        } else {
          // Copier dans le presse-papiers comme fallback
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(text)
            console.log('Contenu copié dans le presse-papiers')
            return true
          }
          return false
        }
      }

      await Share.share({
        title,
        text,
        url,
        dialogTitle: title
      })

      return true
    } catch (error) {
      console.error('Erreur lors du partage:', error)
      return false
    }
  }

  /**
   * Déclenche une vibration
   */
  static async vibrate(style: ImpactStyle = ImpactStyle.Medium): Promise<void> {
    try {
      if (!this.isNative()) {
        // Fallback pour le web
        if (navigator.vibrate) {
          navigator.vibrate(100)
        }
        return
      }

      await Haptics.impact({ style })
    } catch (error) {
      console.error('Erreur lors de la vibration:', error)
    }
  }

  /**
   * Configure le style de la barre de statut
   */
  static async setStatusBarStyle(dark: boolean): Promise<void> {
    try {
      if (!this.isNative()) return

      await StatusBar.setStyle({
        style: dark ? Style.Dark : Style.Light
      })

      await StatusBar.setBackgroundColor({
        color: dark ? '#1f2937' : '#3b82f6'
      })
    } catch (error) {
      console.error('Erreur lors de la configuration de la barre de statut:', error)
    }
  }

  /**
   * Sauvegarde une préférence
   */
  static async setPreference(key: string, value: string): Promise<void> {
    try {
      if (!this.isNative()) {
        localStorage.setItem(key, value)
        return
      }

      await Preferences.set({ key, value })
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la préférence:', error)
    }
  }

  /**
   * Récupère une préférence
   */
  static async getPreference(key: string): Promise<string | null> {
    try {
      if (!this.isNative()) {
        return localStorage.getItem(key)
      }

      const { value } = await Preferences.get({ key })
      return value
    } catch (error) {
      console.error('Erreur lors de la récupération de la préférence:', error)
      return null
    }
  }

  /**
   * Supprime une préférence
   */
  static async removePreference(key: string): Promise<void> {
    try {
      if (!this.isNative()) {
        localStorage.removeItem(key)
        return
      }

      await Preferences.remove({ key })
    } catch (error) {
      console.error('Erreur lors de la suppression de la préférence:', error)
    }
  }

  /**
   * Efface toutes les préférences
   */
  static async clearAllPreferences(): Promise<void> {
    try {
      if (!this.isNative()) {
        localStorage.clear()
        return
      }

      await Preferences.clear()
    } catch (error) {
      console.error('Erreur lors de l\'effacement des préférences:', error)
    }
  }

  /**
   * Vérifie les permissions de la caméra
   */
  static async checkCameraPermissions(): Promise<boolean> {
    try {
      if (!this.isNative()) return true

      const permissions = await Camera.checkPermissions()
      return permissions.camera === 'granted'
    } catch (error) {
      console.error('Erreur lors de la vérification des permissions:', error)
      return false
    }
  }

  /**
   * Demande les permissions de la caméra
   */
  static async requestCameraPermissions(): Promise<boolean> {
    try {
      if (!this.isNative()) return true

      const permissions = await Camera.requestPermissions()
      return permissions.camera === 'granted'
    } catch (error) {
      console.error('Erreur lors de la demande de permissions:', error)
      return false
    }
  }
}
