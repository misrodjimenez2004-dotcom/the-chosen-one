export const fighters = [
  {
    name: 'Kairo',
    style: 'Aggressive elastic brawler',
    hp: 403,
    defense: 0.09,
    power: 1,
    speed: 89,
    reach: 39,
    reaction: 0.16,
    dodge: 0.24,
    color: '#ff684b',
    skills: ['piston', 'flurry', 'hammer', 'sweep', 'ignite', 'storm'],
  },
  {
    name: 'Sora',
    style: 'Agile illusion tactician',
    hp: 395,
    defense: 0.05,
    power: 1.04,
    speed: 103,
    reach: 36,
    reaction: 0.11,
    dodge: 0.41,
    color: '#51cfff',
    skills: ['clones', 'blade', 'vortex', 'relay', 'nova'],
  },
] as const
export type Side = 0 | 1
