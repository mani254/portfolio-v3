import { createSlugBeforeValidateHook } from '../shared/slugHook.ts'

/**
 * Ensures a unique, URL-safe slug is generated from the article title.
 */
export const generateArticleSlug = createSlugBeforeValidateHook('articles', 'title')
