import { getLocalDefaultEmbeddingFunction } from './embedding/localDefaultEmbedding'
import { createChromaClient, type Auth } from './chroma'

import type { Metadata } from 'chromadb'

const RECORD_INCLUDE = ['documents', 'embeddings', 'metadatas'] as const
const QUERY_INCLUDE = ['documents', 'embeddings', 'metadatas', 'distances'] as const
const PAGE_SIZE = 20
const QUERY_K = 10

type QueryErrorResponse = {
  error?: string
}

type ChromaClientInstance = Awaited<ReturnType<typeof createChromaClient>>

type RecordRow = {
  id: string
  document: string
  embedding: number[]
  metadata: Metadata
}

function getEmbeddingFunction() {
  return getLocalDefaultEmbeddingFunction()
}

function getCollection(client: ChromaClientInstance, collectionName: string) {
  return client.getCollection({
    name: collectionName,
    embeddingFunction: getEmbeddingFunction(),
  })
}

function getErrorMessage(response: unknown) {
  if (
    response &&
    typeof response === 'object' &&
    'error' in response &&
    typeof (response as QueryErrorResponse).error === 'string'
  ) {
    return (response as QueryErrorResponse).error as string
  }

  return null
}

export async function fetchCollections(connectionString: string, auth: Auth, tenant: string, database: string) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collections = await client.listCollections()

  return collections.map((collection: { name: string }) => collection.name)
}

export async function fetchRecords(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  page: number,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  const response = await collection.get({
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    include: [...RECORD_INCLUDE],
  })

  return response.ids.map((id: string, index: number) => ({
    id,
    document: response.documents[index] ?? '',
    metadata: response.metadatas[index] ?? {},
    embedding: response.embeddings?.[index] ?? [],
  }))
}

export async function queryRecords(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  queryEmbeddings: number[],
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  const response = await collection.query({
    queryEmbeddings: [queryEmbeddings],
    nResults: QUERY_K,
    include: [...QUERY_INCLUDE],
  })

  const errorMessage = getErrorMessage(response)
  if (errorMessage) {
    throw new Error(errorMessage)
  }

  const ids = response.ids[0] ?? []

  return ids.map((id: string, index: number) => ({
    id,
    document: response.documents[0][index] ?? '',
    metadata: response.metadatas[0][index] ?? {},
    embedding: response.embeddings?.[0][index] ?? [],
    distance: response.distances?.[0][index] ?? 0,
  }))
}

export async function queryRecordById(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  recordId: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  const response = await collection.get({
    ids: [recordId],
    include: [...RECORD_INCLUDE],
  })

  const errorMessage = getErrorMessage(response)
  if (errorMessage) {
    throw new Error(errorMessage)
  }

  if (response.ids.length === 0) {
    throw new Error('RecordNotFound')
  }

  return [
    {
      id: response.ids[0],
      document: response.documents[0] ?? '',
      metadata: response.metadatas[0] ?? {},
      embedding: response.embeddings?.[0] ?? [],
      distance: 0,
    },
  ]
}

export async function queryRecordsText(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  queryText: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  const response = await collection.query({
    queryTexts: [queryText],
    nResults: QUERY_K,
    include: [...QUERY_INCLUDE],
  })

  const errorMessage = getErrorMessage(response)
  if (errorMessage) {
    throw new Error(errorMessage)
  }

  const ids = response.ids[0] ?? []

  return ids.map((id: string, index: number) => ({
    id,
    document: response.documents[0][index] ?? '',
    metadata: response.metadatas[0][index] ?? {},
    embedding: response.embeddings?.[0][index] ?? [],
    distance: response.distances?.[0][index] ?? 0,
  }))
}

export async function countRecord(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  return await collection.count()
}

export async function deleteRecord(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  recordId: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const collection = await getCollection(client, collectionName)

  await collection.delete({ ids: [recordId] })

  return { success: true }
}

export async function deleteCollection(
  connectionString: string,
  auth: Auth,
  collectionName: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)

  await client.deleteCollection({ name: collectionName })

  return { success: true }
}

export async function updateCollection(
  connectionString: string,
  auth: Auth,
  oldName: string,
  newName: string,
  tenant: string,
  database: string
) {
  const client = await createChromaClient(connectionString, auth, tenant, database)
  const embeddingFunction = getEmbeddingFunction()
  const oldCollection = await getCollection(client, oldName)
  const { embeddingFunction: _ignoredEmbeddingFunction, ...collectionConfiguration } =
    (oldCollection.configuration as Record<string, unknown>) || {}

  const records = await oldCollection.get({
    include: [...RECORD_INCLUDE],
  })

  const newCollection = await client.createCollection({
    name: newName,
    embeddingFunction,
    configuration: collectionConfiguration as never,
    metadata: oldCollection.metadata,
  })

  if (records.ids.length > 0) {
    const validRows = records.ids
      .map((id: string, index: number) => ({
        id,
        document: records.documents?.[index] ?? null,
        embedding: records.embeddings?.[index] ?? null,
        metadata: records.metadatas?.[index] ?? null,
      }))
      .filter(
        (row): row is RecordRow =>
          typeof row.document === 'string' && Array.isArray(row.embedding) && row.metadata != null
      )

    if (validRows.length > 0) {
      await newCollection.add({
        ids: validRows.map((row: RecordRow) => row.id),
        documents: validRows.map((row: RecordRow) => row.document),
        embeddings: validRows.map((row: RecordRow) => row.embedding),
        metadatas: validRows.map((row: RecordRow) => row.metadata),
      })
    }
  }

  await client.deleteCollection({ name: oldName })

  return { success: true, newName }
}
