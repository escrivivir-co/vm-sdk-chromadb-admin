import { Buffer } from 'node:buffer'

import type { ChromaClient } from 'chromadb'

export type Auth = {
  authType: string
  token: string
  username: string
  password: string
}

function parseConnectionString(connectionString: string) {
  const url = new URL(connectionString)

  return {
    host: url.hostname || 'localhost',
    port: url.port ? Number.parseInt(url.port, 10) : url.protocol === 'https:' ? 443 : 8000,
    ssl: url.protocol === 'https:',
  }
}

function createAuthHeaders(auth: Auth): Record<string, string> | undefined {
  if (auth.authType === 'token' && auth.token) {
    return {
      Authorization: `Bearer ${auth.token}`,
      'X-Chroma-Token': auth.token,
    }
  }

  if (auth.authType === 'basic' && auth.username) {
    const credentials = Buffer.from(`${auth.username}:${auth.password}`).toString('base64')

    return {
      Authorization: `Basic ${credentials}`,
    }
  }

  return undefined
}

export async function createChromaClient(
  connectionString: string,
  auth: Auth,
  tenant: string,
  database: string
): Promise<ChromaClient> {
  const { host, port, ssl } = parseConnectionString(connectionString)
  const headers = createAuthHeaders(auth)
  const { ChromaClient } = await import('chromadb')

  return new ChromaClient({
    host,
    port,
    ssl,
    tenant,
    database,
    headers,
  })
}
