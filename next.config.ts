import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
  sassOptions: {
    // Lets SCSS modules use `@use 'styles/mixins'` instead of ../../ paths
    loadPaths: [path.join(process.cwd(), 'src')],
  },
}

export default nextConfig
