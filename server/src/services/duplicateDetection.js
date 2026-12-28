import Issue from '../models/Issue.js'
const stop = new Set([
  'the',
  'and',
  'near',
  'road',
  'main',
  'with',
  'this',
  'that',
  'issue',
  'report',
  'area',
  'for',
])
const words = (s = '') =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stop.has(w)),
  )
export async function findDuplicates(input) {
  const since = new Date(Date.now() - 30 * 86400000)
  const query = {
    createdAt: { $gte: since },
    isDemoData: false,
    status: { $nin: ['Resolved', 'Citizen Confirmation'] },
    category: input.category,
  }
  if (input.location?.coordinates?.length === 2)
    query['location.geo'] = {
      $near: { $geometry: { type: 'Point', coordinates: input.location.coordinates }, $maxDistance: 1000 },
    }
  const candidates = await Issue.find(query)
    .select('issueId title category status ward location createdAt')
    .limit(30)
    .lean()
  const incoming = words(`${input.title} ${input.description} ${input.location?.address}`)
  return candidates
    .filter((item) => {
      const compare = words(`${item.title} ${item.location?.address}`)
      const shared = [...incoming].filter((w) => compare.has(w)).length
      return (input.ward && item.ward === input.ward && shared >= 1) || shared >= 2
    })
    .slice(0, 5)
}
