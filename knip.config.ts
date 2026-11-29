import type { KnipConfig } from 'knip'

const config: KnipConfig = {
  ignore: [
    'src/components/ui/**',
    'src/tanstack-table.d.ts',
    'src/types/i18next.d.ts',
    'src/api/schema.d.ts',
  ],
  ignoreDependencies: [
    // Consumed by ignored shadcn UI primitives in src/components/ui/**
    '@radix-ui/react-scroll-area',
    '@radix-ui/react-tabs',
    'input-otp',
    'react-day-picker',
  ],
}

export default config
