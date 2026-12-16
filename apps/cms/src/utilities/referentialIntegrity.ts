import type { PayloadRequest } from 'payload'
import { APIError } from 'payload'

/**
 * Asserts that a media file is not referenced by any article, course, author,
 * user profile, or site-settings global before allowing deletion.
 */
export async function assertMediaNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const mediaId = String(id)

  const mediaDoc = await req.payload
    .findByID({
      collection: 'media',
      id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)

  const mediaLabel = mediaDoc?.alt || mediaDoc?.filename || `ID ${id}`

  // Parallel, high-speed checks with limit: 1 and depth: 0
  const [
    articleRef,
    courseRef,
    authorRef,
    userRef,
    siteSettings,
    projectRef,
    techRef,
    expRef,
    eduRef,
    resumeGlobal,
  ] = await Promise.all([
    req.payload.find({
      collection: 'articles',
      where: {
        or: [
          { coverImage: { equals: id } },
          { 'seo.ogImage': { equals: id } },
          { 'sections.content.image': { equals: id } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'courses',
      where: {
        or: [
          { coverImage: { equals: id } },
          { thumbnail: { equals: id } },
          { 'seo.ogImage': { equals: id } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'authors',
      where: { profileImage: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'users',
      where: { avatar: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload
      .findGlobal({
        slug: 'site-settings',
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null),
    req.payload.find({
      collection: 'projects',
      where: {
        or: [
          { mainImage: { equals: id } },
          { additionalImage1: { equals: id } },
          { additionalImage2: { equals: id } },
          { 'seo.ogImage': { equals: id } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null),
    req.payload.find({
      collection: 'technologies',
      where: { image: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null),
    req.payload.find({
      collection: 'experience',
      where: { logo: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null),
    req.payload.find({
      collection: 'education',
      where: { iconImage: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }).catch(() => null),
    req.payload
      .findGlobal({
        slug: 'resume',
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null),
  ])

  const references: string[] = []

  if (articleRef?.docs?.length) {
    const doc = articleRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Article "${doc.title || doc.id}"`)
  }

  if (courseRef?.docs?.length) {
    const doc = courseRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Course "${doc.title || doc.id}"`)
  }

  if (authorRef?.docs?.length) {
    const doc = authorRef.docs[0] as { name?: string; id?: string | number }
    references.push(`Author "${doc.name || doc.id}"`)
  }

  if (userRef?.docs?.length) {
    const doc = userRef.docs[0] as { email?: string; id?: string | number }
    references.push(`User "${doc.email || doc.id}"`)
  }

  if (projectRef?.docs?.length) {
    const doc = projectRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Project "${doc.title || doc.id}"`)
  }

  if (techRef?.docs?.length) {
    const doc = techRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Technology "${doc.title || doc.id}"`)
  }

  if (expRef?.docs?.length) {
    const doc = expRef.docs[0] as { companyName?: string; id?: string | number }
    references.push(`Experience "${doc.companyName || doc.id}"`)
  }

  if (eduRef?.docs?.length) {
    const doc = eduRef.docs[0] as { university?: string; id?: string | number }
    references.push(`Education "${doc.university || doc.id}"`)
  }

  if (resumeGlobal) {
    const resume = resumeGlobal as { resumePdf?: unknown }
    const resumePdfId =
      typeof resume.resumePdf === 'object' && resume.resumePdf !== null
        ? (resume.resumePdf as { id: string | number }).id
        : resume.resumePdf
    if (String(resumePdfId) === mediaId) references.push('Resume (PDF)')
  }

  if (siteSettings) {
    const settings = siteSettings as {
      logo?: unknown
      favicon?: unknown
      defaultSeo?: { ogImage?: unknown }
    }
    const logoId = typeof settings.logo === 'object' && settings.logo !== null
      ? (settings.logo as { id: string | number }).id
      : settings.logo
    const faviconId = typeof settings.favicon === 'object' && settings.favicon !== null
      ? (settings.favicon as { id: string | number }).id
      : settings.favicon
    const ogId = typeof settings.defaultSeo?.ogImage === 'object' && settings.defaultSeo?.ogImage !== null
      ? (settings.defaultSeo.ogImage as { id: string | number }).id
      : settings.defaultSeo?.ogImage

    if (String(logoId) === mediaId) references.push('Site Settings (Logo)')
    if (String(faviconId) === mediaId) references.push('Site Settings (Favicon)')
    if (String(ogId) === mediaId) references.push('Site Settings (Default OG Image)')
  }

  // Also check if media is embedded inside Lexical richText upload nodes
  const lexicalCollections: Array<{ collection: 'articles' | 'courses' | 'projects'; label: string }> = [
    { collection: 'articles', label: 'Article Rich Text' },
    { collection: 'courses', label: 'Course Description' },
    { collection: 'projects', label: 'Project Details' },
  ]
  for (const entry of lexicalCollections) {
    if (references.length > 0) break
    const res = await req.payload
      .find({
        collection: entry.collection,
        limit: 50,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null)
    if (res?.docs?.length) {
      const needle = `"${mediaId}"`
      const matched = res.docs.find((d) => JSON.stringify(d).includes(needle)) as
        | { title?: string; id?: string | number }
        | undefined
      if (matched) {
        references.push(`${entry.label} "${matched.title || matched.id}"`)
      }
    }
  }

  if (references.length > 0) {
    throw new APIError(
      `Cannot delete media "${mediaLabel}": it is currently in use by ${references.join(', ')}. Please remove or replace this media item in the referencing content before deleting.`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Asserts that a category is not referenced by any article, course, or child category
 * before allowing deletion.
 */
export async function assertCategoryNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const catDoc = await req.payload
    .findByID({
      collection: 'categories',
      id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)

  const catLabel = catDoc?.name || `ID ${id}`

  const [articleRef, courseRef, childCategoryRef] = await Promise.all([
    req.payload.find({
      collection: 'articles',
      where: { categories: { contains: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'courses',
      where: { categories: { contains: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'categories',
      where: { parent: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const references: string[] = []

  if (articleRef?.docs?.length) {
    const doc = articleRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Article "${doc.title || doc.id}"`)
  }

  if (courseRef?.docs?.length) {
    const doc = courseRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Course "${doc.title || doc.id}"`)
  }

  if (childCategoryRef?.docs?.length) {
    const doc = childCategoryRef.docs[0] as { name?: string; id?: string | number }
    references.push(`Subcategory "${doc.name || doc.id}"`)
  }

  if (references.length > 0) {
    throw new APIError(
      `Cannot delete category "${catLabel}": it is currently referenced by ${references.join(', ')}. Please reassign or remove this category from the referencing content first.`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Asserts that a tag is not referenced by any article or course before allowing deletion.
 */
export async function assertTagNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const tagDoc = await req.payload
    .findByID({
      collection: 'tags',
      id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)

  const tagLabel = tagDoc?.name || `ID ${id}`

  const [articleRef, courseRef] = await Promise.all([
    req.payload.find({
      collection: 'articles',
      where: { tags: { contains: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'courses',
      where: { tags: { contains: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const references: string[] = []

  if (articleRef?.docs?.length) {
    const doc = articleRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Article "${doc.title || doc.id}"`)
  }

  if (courseRef?.docs?.length) {
    const doc = courseRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Course "${doc.title || doc.id}"`)
  }

  if (references.length > 0) {
    throw new APIError(
      `Cannot delete tag "${tagLabel}": it is currently attached to ${references.join(', ')}. Please remove this tag from the referencing content first.`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Asserts that an author profile is not referenced by any article, course, or user.
 */
export async function assertAuthorNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const authorDoc = await req.payload
    .findByID({ collection: 'authors', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  const label = authorDoc?.name || `ID ${id}`

  const [articleRef, courseRef, userRef] = await Promise.all([
    req.payload.find({
      collection: 'articles',
      where: { author: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'courses',
      where: { author: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    req.payload.find({
      collection: 'users',
      where: { authorProfile: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const references: string[] = []
  if (articleRef?.docs?.length) {
    const doc = articleRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Article "${doc.title || doc.id}"`)
  }
  if (courseRef?.docs?.length) {
    const doc = courseRef.docs[0] as { title?: string; id?: string | number }
    references.push(`Course "${doc.title || doc.id}"`)
  }
  if (userRef?.docs?.length) {
    const doc = userRef.docs[0] as { email?: string; id?: string | number }
    references.push(`User "${doc.email || doc.id}"`)
  }

  if (references.length > 0) {
    throw new APIError(
      `Cannot delete author "${label}": it is currently referenced by ${references.join(', ')}.`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Asserts that a course is not referenced by any article lesson.
 */
export async function assertCourseNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const courseDoc = await req.payload
    .findByID({ collection: 'courses', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  const label = courseDoc?.title || `ID ${id}`

  const articleRef = await req.payload.find({
    collection: 'articles',
    where: {
      or: [
        { course: { equals: id } },
        { 'courseMetadata.course': { equals: id } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (articleRef?.docs?.length) {
    const doc = articleRef.docs[0] as { title?: string; id?: string | number }
    throw new APIError(
      `Cannot delete course "${label}": it still contains Article "${doc.title || doc.id}".`,
      400,
      undefined,
      true,
    )
  }
}

/**
 * Asserts that a technology is not referenced by any portfolio project.
 */
export async function assertTechnologyNotReferenced(
  req: PayloadRequest,
  id: string | number,
): Promise<void> {
  const techDoc = await req.payload
    .findByID({ collection: 'technologies', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  const label = techDoc?.title || `ID ${id}`

  const projectRef = await req.payload.find({
    collection: 'projects',
    where: { toolsAndLanguages: { contains: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (projectRef?.docs?.length) {
    const doc = projectRef.docs[0] as { title?: string; id?: string | number }
    throw new APIError(
      `Cannot delete technology "${label}": it is referenced by Project "${doc.title || doc.id}".`,
      400,
      undefined,
      true,
    )
  }
}

