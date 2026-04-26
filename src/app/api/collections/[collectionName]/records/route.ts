import { NextResponse } from 'next/server'

import { extractAuth, extractConnectionString, extractDatabase, extractTenant } from '@/lib/server/params'
import {
  countRecord,
  fetchRecords,
  queryRecordById,
  queryRecords,
  queryRecordsText,
  deleteRecord,
} from '@/lib/server/db'

// without query embeddings
export async function GET(request: Request, { params }: { params: { collectionName: string } }) {
  const connectionString = extractConnectionString(request)
  const auth = extractAuth(request)
  const page = extractPage(request)
  const tenant = extractTenant(request)
  const database = extractDatabase(request)

  try {
    const data = await fetchRecords(connectionString, auth, params.collectionName, page, tenant, database)
    const totalCount = await countRecord(connectionString, auth, params.collectionName, tenant, database)

    return NextResponse.json({
      total: totalCount,
      page: page,
      records: data,
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: (error as Error).message,
      },
      { status: 500 }
    )
  }
}

// with query embeddings
// src/app/api/collections/[collectionName]/records/route.ts

export async function POST(request: Request, { params }: { params: { collectionName: string } }) {
  const connectionString = extractConnectionString(request)
  const auth = extractAuth(request)
  const queryInput = await extractQuery(request)
  const tenant = extractTenant(request)
  const database = extractDatabase(request)

  try {
    if (queryInput.kind === 'vector') {
      const data = await queryRecords(connectionString, auth, params.collectionName, queryInput.value, tenant, database)
      return NextResponse.json({
        records: data,
      })
    } else if (queryInput.kind === 'id') {
      const data = await queryRecordById(
        connectionString,
        auth,
        params.collectionName,
        queryInput.value,
        tenant,
        database
      )
      return NextResponse.json({
        records: data,
      })
    } else {
      const data = await queryRecordsText(
        connectionString,
        auth,
        params.collectionName,
        queryInput.value,
        tenant,
        database
      )
      return NextResponse.json({
        records: data,
      })
    }
  } catch (error: any) {
    if ((error as Error).message === 'InvalidDimension') {
      return NextResponse.json(
        {
          error:
            'Invalid dimension for query embeddings. Please provide embeddings with the same dimension as the collection.',
        },
        { status: 400 }
      )
    } else if ((error as Error).message === 'RecordNotFound') {
      return NextResponse.json(
        {
          error: 'No matching record found for the provided ID.',
        },
        { status: 404 }
      )
    }
    return NextResponse.json(
      {
        error: 'An unexpected error occurred.',
      },
      { status: 500 }
    )
  }
}

function extractPage(request: Request) {
  const url = new URL(request.url)
  const searchParams = new URLSearchParams(url.search)
  return parseInt(searchParams.get('page') || '1', 10)
}

type ParsedQuery = { kind: 'vector'; value: number[] } | { kind: 'id'; value: string } | { kind: 'text'; value: string }

async function extractQuery(request: Request): Promise<ParsedQuery> {
  const res = await request.json()
  const query = res.query
  const mode = res.mode

  if (mode === 'text' && typeof query === 'string') {
    return { kind: 'text', value: query }
  }

  if (typeof query === 'string') {
    if (query.includes(',')) {
      try {
        return {
          kind: 'vector',
          value: query.split(',').map((item: string) => parseFloat(item.trim())),
        }
      } catch (error) {
        return { kind: 'id', value: query }
      }
    } else {
      return { kind: 'id', value: query }
    }
  } else if (Array.isArray(query)) {
    return { kind: 'vector', value: query }
  } else {
    throw new Error('Invalid query format')
  }
}

// DELETE method to delete a record by ID
export async function DELETE(request: Request, { params }: { params: { collectionName: string } }) {
  const connectionString = extractConnectionString(request)
  const auth = extractAuth(request)
  const tenant = extractTenant(request)
  const database = extractDatabase(request)

  try {
    const body = await request.json()
    const recordId = body.id

    if (!recordId) {
      return NextResponse.json(
        {
          error: 'Record ID is required',
        },
        { status: 400 }
      )
    }

    await deleteRecord(connectionString, auth, params.collectionName, recordId, tenant, database)

    return NextResponse.json({
      success: true,
      message: 'Record deleted successfully',
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: (error as Error).message,
      },
      { status: 500 }
    )
  }
}
