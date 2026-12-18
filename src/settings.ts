import { Injectable } from '@angular/core'
import { SettingsTabProvider } from 'tabby-settings'
import { TranslateService } from 'tabby-core'
import { SyncAndBackupSettingsTabComponent } from './components/syncAndBackupSettingsTab.component'
import { registerTranslations } from './i18n'

/**
 * Settings Tab Provider for Tabby Sync & Backup
 * Registers a tab in the left settings navigation of Tabby
 */
@Injectable()
export class SyncAndBackupSettingsTabProvider extends SettingsTabProvider {
    id = 'sync-and-backup'
    icon = 'cloud'
    // Tabby's settings sidebar renders `{{ provider.title | translate }}`,
    // so this must stay a translation key rather than an already-resolved
    // string. Resolving it in the constructor bakes in whatever language was
    // active at plugin-load time (usually en-US) and breaks localization.
    title = 'SYNC_BACKUP.TAB_TITLE'
    weight = 10

    constructor(private translate: TranslateService) {
        super()
        registerTranslations(this.translate)
    }

    getComponentType(): any {
        return SyncAndBackupSettingsTabComponent
    }
}
