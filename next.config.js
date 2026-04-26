/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['chromadb', '@xenova/transformers', '@chroma-core/default-embed', 'sharp'],
  },
}

module.exports = nextConfig
