import path from 'path'

import type { ChromaClient, EmbeddingFunction } from 'chromadb'

export const LOCAL_DEFAULT_EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2'
export const LOCAL_DEFAULT_EMBEDDING_DIMENSION = 384

export type LocalDefaultEmbeddingConfig = {
  cacheDir: string
  modelName: string
  normalize: boolean
  pooling: 'mean'
}

let embeddingPipelinePromise: Promise<any> | null = null
let embeddingFunctionSingleton: LocalDefaultEmbeddingFunction | null = null

function resolveModelCacheDir() {
  return process.env.VECTOR_MACHINE_MODEL_CACHE || path.resolve(process.cwd(), '..', 'VectorMachineSDK', '.model-cache')
}

async function getEmbeddingPipeline() {
  const { env, pipeline } = await import('@xenova/transformers')

  env.cacheDir = resolveModelCacheDir()

  if (!embeddingPipelinePromise) {
    embeddingPipelinePromise = pipeline('feature-extraction', LOCAL_DEFAULT_EMBEDDING_MODEL)
  }

  return embeddingPipelinePromise
}

export class LocalDefaultEmbeddingFunction implements EmbeddingFunction {
  public readonly name = 'local-default-all-minilm-l6-v2'

  public async generate(texts: string[]): Promise<number[][]> {
    const embedder = await getEmbeddingPipeline()
    const output = await embedder(texts, { pooling: 'mean', normalize: true })

    return output.tolist() as number[][]
  }

  public getConfig(): LocalDefaultEmbeddingConfig {
    return {
      cacheDir: resolveModelCacheDir(),
      modelName: LOCAL_DEFAULT_EMBEDDING_MODEL,
      normalize: true,
      pooling: 'mean',
    }
  }

  public validateConfigUpdate(_config: Record<string, unknown>) {}

  public static buildFromConfig(
    _config: LocalDefaultEmbeddingConfig,
    _client?: ChromaClient
  ): LocalDefaultEmbeddingFunction {
    return new LocalDefaultEmbeddingFunction()
  }
}

export function getLocalDefaultEmbeddingFunction() {
  if (!embeddingFunctionSingleton) {
    embeddingFunctionSingleton = new LocalDefaultEmbeddingFunction()
  }

  return embeddingFunctionSingleton
}
