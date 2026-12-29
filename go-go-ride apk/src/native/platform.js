import { Capacitor } from '@capacitor/core'

/** True inside the Android (or iOS) app, false in a normal browser. */
export const isNativeApp = () => Capacitor.isNativePlatform()

export const platform = () => Capacitor.getPlatform() // 'android' | 'ios' | 'web'

/**
 * True in the app made for Google Play (build-play.bat). Play delivers the updates there and doesn't
 * allow an app to offer its own download, so the update popup is left out.
 */
export const PLAY_BUILD = import.meta.env.VITE_STORE === 'play'
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.gogoride.app'
