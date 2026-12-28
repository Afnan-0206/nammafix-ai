export const categories = [
  'Pothole / Road Damage',
  'Garbage / Waste',
  'Broken Streetlight',
  'Water Leakage',
  'Drainage Issue',
  'Public Infrastructure Damage',
  'Other',
]

const rows = [
  [
    'Pothole at the market crossing',
    'Whitefield',
    'pothole_whitefield',
    'In Progress',
    'A deep pothole forces two-wheelers into oncoming traffic by the market entrance.',
  ],
  [
    'Waste blocking the bus stop',
    'Brookefield',
    'garbage_brookefield',
    'Reported',
    'Boxes and bags are blocking the footpath outside the bus shelter.',
  ],
  [
    'Streetlight out on 6th Cross',
    'Kundalahalli',
    'streetlight_kundalahalli',
    'Assigned',
    'The streetlight at the bend has been dark for a week.',
  ],
  [
    'Burst pipe near the junction',
    'Varthur',
    'water_leak_varthur',
    'Verified',
    'Water from a broken pipe is flowing across the junction.',
  ],
  [
    'Open drain beside the shops',
    'Varthur',
    'drain_varthur',
    'Reported',
    'A broken slab has left a gap in the footpath.',
  ],
]
export const samples = rows.map(([title, ward, photo, status, description], i) => ({
  issueId: 'NF-SAMPLE-' + (101 + i),
  title,
  ward,
  status,
  description,
  category: categories[i],
  images: [{ url: '/civic_' + photo + '.webp' }],
  location: { address: ward + ', Bengaluru' },
  createdAt: new Date(Date.now() - (i * 6 + 1) * 3600000).toISOString(),
}))
