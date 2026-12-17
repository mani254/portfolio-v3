import type { CollectionBeforeChangeHook } from 'payload'
import { APIError } from 'payload'
import { allocateCourseLessonNumber } from '@/utilities/courseSequence'
import { extractRelationId } from '@/utilities/relations'

/**
 * Assigns an atomic, concurrency-safe pageNumber to a course lesson upon publication.
 */
export const generateCoursePageNumber: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data

  const articleType = data.articleType || originalDoc?.articleType || 'blog'

  // Non-course articles should never have course or pageNumber fields
  if (articleType !== 'course') {
    data.course = null
    data.pageNumber = null
    if (data.courseMetadata) {
      data.courseMetadata.course = null
      data.courseMetadata.pageNumber = null
    }
    return data
  }

  const isPublishing = data._status === 'published'
  if (!isPublishing) {
    return data
  }

  const origMeta = (
    originalDoc as
      | { courseMetadata?: { pageNumber?: number; course?: unknown } }
      | undefined
  )?.courseMetadata

  const origCourseId = extractRelationId(originalDoc?.course ?? origMeta?.course)
  const courseId = extractRelationId(
    data.course ?? data.courseMetadata?.course ?? originalDoc?.course ?? origMeta?.course,
  )

  if (!courseId) {
    throw new APIError(
      'Course lesson cannot be published without selecting a parent Course.',
      400,
      undefined,
      true,
    )
  }

  const courseChanged =
    origCourseId !== undefined && String(courseId) !== String(origCourseId)

  const existingNumber = courseChanged
    ? null
    : (data.pageNumber ??
      data.courseMetadata?.pageNumber ??
      originalDoc?.pageNumber ??
      origMeta?.pageNumber)

  if (typeof existingNumber === 'number' && existingNumber > 0) {
    data.pageNumber = existingNumber
    if (data.courseMetadata) {
      data.courseMetadata.pageNumber = existingNumber
    }
    return data
  }

  const assignedNumber = await allocateCourseLessonNumber({
    payload: req.payload,
    req,
    courseId,
    currentArticleId: originalDoc?.id,
    existingPageNumber: existingNumber,
  })

  data.pageNumber = assignedNumber
  data.course = courseId
  if (data.courseMetadata) {
    data.courseMetadata.pageNumber = assignedNumber
    data.courseMetadata.course = courseId
  }

  return data
}
