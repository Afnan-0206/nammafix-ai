import { DEPARTMENTS } from '../models/Issue.js'
const rules = [
  {
    category: 'Pothole / Road Damage',
    words: ['pothole', 'road', 'asphalt', 'crater'],
    department: DEPARTMENTS[0],
    hours: 48,
  },
  {
    category: 'Garbage / Waste',
    words: ['garbage', 'waste', 'dump', 'rubbish'],
    department: DEPARTMENTS[1],
    hours: 24,
  },
  {
    category: 'Broken Streetlight',
    words: ['streetlight', 'street light', 'lamp', 'dark'],
    department: DEPARTMENTS[2],
    hours: 48,
  },
  {
    category: 'Water Leakage',
    words: ['water', 'leak', 'pipe', 'pipeline'],
    department: DEPARTMENTS[3],
    hours: 24,
  },
  {
    category: 'Drainage Issue',
    words: ['drain', 'sewage', 'flood', 'sewer'],
    department: DEPARTMENTS[4],
    hours: 48,
  },
]
export function triageIssue(input) {
  const text = `${input.title} ${input.description}`.toLowerCase()
  const selected = rules.find((item) => item.category === input.category)
  const fallback = {
    category: 'Public Infrastructure Damage',
    words: [],
    department: DEPARTMENTS[5],
    hours: 72,
  }
  const tokens = new Set(text.match(/[a-z]+/g) || [])
  const matches = rules
    .map((rule) => ({
      rule,
      score: rule.words.reduce(
        (sum, word) =>
          sum +
          ((word.includes(' ') ? text.includes(word) : tokens.has(word)) ? (word === 'road' ? 1 : 3) : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
  const rule = input.category ? selected || fallback : matches[0].score ? matches[0].rule : fallback
  const safetyKeywords = ['injury', 'dangerous', 'accident', 'exposed wire', 'collapse', 'flood'].filter(
    (word) => text.includes(word),
  )
  const priorityScore = Math.min(100, 35 + safetyKeywords.length * 20 + (input.images?.length ? 5 : 0))
  const severity =
    priorityScore >= 85 ? 'Critical' : priorityScore >= 65 ? 'High' : priorityScore >= 45 ? 'Medium' : 'Low'
  return {
    category: input.category || rule.category,
    department: rule.department,
    priorityScore,
    severity,
    targetResolutionAt: new Date(Date.now() + rule.hours * 3600000),
    triage: {
      source: 'transparent-rules',
      version: '1.0.0',
      classifiedAt: new Date(),
      explanation: `Matched ${input.category ? 'citizen-selected category' : rule.words.length ? rule.words.filter((word) => text.includes(word)).join(', ') : 'general infrastructure fallback'}; urgency rises with safety keywords and attached evidence.`,
      summary: input.description.trim().slice(0, 180),
      safetyKeywords,
    },
  }
}
