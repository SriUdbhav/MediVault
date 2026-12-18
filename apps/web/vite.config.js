import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  if (mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    const apiBaseUrl =
      process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL

    if (!apiBaseUrl) {
      throw new Error(
        'VITE_API_BASE_URL must be set for production builds.'
      )
    }

    let parsedApiUrl

    try {
      parsedApiUrl = new URL(apiBaseUrl)
    } catch {
      throw new Error('VITE_API_BASE_URL must be a valid HTTPS URL.')
    }

    if (parsedApiUrl.protocol !== 'https:') {
      throw new Error('VITE_API_BASE_URL must use HTTPS in production.')
    }
  }

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react()],
  }
})
