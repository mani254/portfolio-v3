import { registerAs } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { IsIn, IsOptional, IsString, validateSync } from 'class-validator';

class AiEnv {
  @IsString()
  ENVIRONMENT: string = 'local';

  @IsIn(['local', 'chroma'])
  VECTOR_STORE: 'local' | 'chroma' = 'chroma';

  @IsString()
  CHROMA_URL: string = 'http://localhost:8000';

  @IsString()
  CHROMA_COLLECTION: string = 'portfolio';

  @IsOptional()
  @IsString()
  GROQ_CHATAPI_DEVELOPMENT_API_KEY?: string;

  @IsOptional()
  @IsString()
  GROQ_CHATAPI_PRODUCTION_API_KEY?: string;

  @IsOptional()
  @IsString()
  GEMINI_CHATAPI_DEVELOPMENT_API_KEY?: string;

  @IsOptional()
  @IsString()
  GEMINI_CHATAPI_PRODUCTION_API_KEY?: string;
}

function validate(config: Record<string, unknown>) {
  const validated = plainToInstance(AiEnv, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(`AI config validation failed:\n${errors.toString()}`);
  }
  return validated;
}

export default registerAs('ai', () => {
  const env = validate(process.env as Record<string, unknown>);
  const isProd = env.ENVIRONMENT === 'production';

  return {
    environment: env.ENVIRONMENT,
    vectorStore: env.VECTOR_STORE,
    chromaUrl: env.CHROMA_URL,
    chromaCollection: env.CHROMA_COLLECTION,
    groqApiKey: isProd
      ? env.GROQ_CHATAPI_PRODUCTION_API_KEY || ''
      : env.GROQ_CHATAPI_DEVELOPMENT_API_KEY || '',
    geminiApiKey: isProd
      ? env.GEMINI_CHATAPI_PRODUCTION_API_KEY || ''
      : env.GEMINI_CHATAPI_DEVELOPMENT_API_KEY || '',
  };
});
