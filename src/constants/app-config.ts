import { env } from '@/utils/env'

const apiOrigin = env.VITE_SERVER_API_URL.replace(/\/+$/, '')
const apiPrefix = (env.VITE_SERVER_API_PREFIX ?? '/api/v1').replace(/\/+$/, '')

export const API_BASE_URL = `${apiOrigin}${apiPrefix}` as const
export const API_TIMEOUT = env.VITE_SERVER_API_TIMEOUT
export const USE_MOCK = env.VITE_USE_MOCK
