import { en } from './en'
import { ru } from './ru'
import { zhCN } from './zh-cn'

export { en, ru, zhCN }

export type TranslationDict = typeof en

/**
 * Plugin dictionaries keyed by Tabby/ngx-translate language code.
 * Note: `zh` and `ru` are aliases, but Tabby core only knows `zh-CN`/`ru-RU`.
 */
const PLUGIN_DICTS: Record<string, any> = {
    'en-US': en,
    'en': en,
    'ru-RU': ru,
    'ru': ru,
    'zh-CN': zhCN,
    'zh': zhCN,
}

/**
 * Tabby's ngx-translate parser interpolates `{{ name }}` templates, not the
 * single-brace `{name}` placeholders used by this plugin's dictionaries.
 * Normalize them while inserting so `translate.instant(key, params)` fills in
 * plugin names, device names and other runtime values.
 */
function toNgxTemplate(value: string): string {
    return value.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, '{{ $1 }}')
}

/** Fill in missing leaves only — never overwrite keys coming from Tabby core. */
function mergeMissing(target: any, source: any): void {
    if (!source || typeof source !== 'object') return
    for (const key of Object.keys(source)) {
        const srcVal = source[key]
        if (srcVal && typeof srcVal === 'object' && !Array.isArray(srcVal)) {
            if (!target[key] || typeof target[key] !== 'object') {
                target[key] = {}
            }
            mergeMissing(target[key], srcVal)
        } else if (target[key] === undefined) {
            target[key] = typeof srcVal === 'string' ? toNgxTemplate(srcVal) : srcVal
        }
    }
}

function getLoadedTranslations(translate: any, lang: string): any {
    try {
        return translate?.translations?.[lang]
    } catch {
        return undefined
    }
}

function applyDict(translate: any, lang: string): boolean {
    const dict = PLUGIN_DICTS[lang]
    const loaded = getLoadedTranslations(translate, lang)
    if (!dict || !loaded || typeof loaded !== 'object' || Object.keys(loaded).length === 0) {
        return false
    }
    mergeMissing(loaded, dict)
    return true
}

const hookedServices = new WeakSet<object>()

/**
 * Registers plugin dictionaries into Tabby's TranslateService.
 *
 * Bug being avoided: calling `translate.setTranslation(lang, dict, true)` at
 * plugin construction time adds `zh-CN`/`ru-RU` to `translate.langs` before
 * Tabby core loads its own `.po` pack. `LocaleService.setLocale()` skips
 * loading the core pack when the language is already listed, so the whole UI
 * ends up with raw keys / broken Chinese text.
 *
 * Fix: never call `setTranslation` and never touch `langs`. Only merge missing
 * keys into a language pack that is already loaded, and re-apply when Tabby
 * core later finishes loading a pack (onTranslationChange / onLangChange /
 * onDefaultLangChange).
 */
export function registerTranslations(translate: any): void {
    if (!translate) return

    for (const lang of Object.keys(PLUGIN_DICTS)) {
        applyDict(translate, lang)
    }

    if (hookedServices.has(translate)) return
    hookedServices.add(translate)

    const handler = (evt: any): void => {
        const lang = evt && evt.lang
        if (typeof lang === 'string' && PLUGIN_DICTS[lang]) {
            applyDict(translate, lang)
        }
    }

    for (const evtName of ['onTranslationChange', 'onLangChange', 'onDefaultLangChange']) {
        const emitter = translate[evtName]
        if (emitter && typeof emitter.subscribe === 'function') {
            emitter.subscribe(handler)
        }
    }
}
