import type { MessageKey } from '../i18n/index.ts'
import { glassLook } from './images.ts'
import type { ShopImage } from './images.ts'

// The ids of the catalog are the keys of the look names and the names of the shop pictures.
export const lookName = (id: string) => id as MessageKey
export const shopPicture = (id: string) => glassLook.shop(id as ShopImage)
