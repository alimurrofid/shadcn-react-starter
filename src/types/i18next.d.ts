import type { resources } from '@/plugins/i18n'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: (typeof resources)['en']
    allowNull: false
  }
}
