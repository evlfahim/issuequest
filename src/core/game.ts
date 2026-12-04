import type { GameConfig, GameState, Issue, IssueStatus, Tile, Vec } from './types'

/** Deterministic PRNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const STATUSES: IssueStatus[] = ['open', 'in-progress', 'blocked', 'resolved']

function inBounds(x: number, y: number, w: number, h: number): boolean {
  return x >= 0 && y >= 0 && x < w && y < h
}

/** Generate a deterministic map: border walls, a few rooms, corridors connecting them. */
export function generateMap(width: number, height: number, rng: () => number): Tile[][] {
  const tiles: Tile[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ type: 'wall' as const }))
  )
  // carve a central corridor cross + a few rooms
  const rooms: { x: number; y: number; w: number; h: number }[] = []
  const roomCount = 3 + Math.floor(rng() * 3)
  for (let i = 0; i < roomCount; i++) {
    const rw = 3 + Math.floor(rng() * 4)
    const rh = 3 + Math.floor(rng() * 3)
    const rx = 1 + Math.floor(rng() * (width - rw - 2))
    const ry = 1 + Math.floor(rng() * (height - rh - 2))
    rooms.push({ x: rx, y: ry, w: rw, h: rh })
    for (let y = ry; y < ry + rh; y++)
      for (let x = rx; x < rx + rw; x++) tiles[y][x] = { type: 'floor' }
  }
  // corridors between consecutive room centers
  for (let i = 0; i < rooms.length - 1; i++) {
    const a = rooms[i], b = rooms[i + 1]
    let x = a.x + Math.floor(a.w / 2), y = a.y + Math.floor(a.h / 2)
    const tx = b.x + Math.floor(b.w / 2), ty = b.y + Math.floor(b.h / 2)
    while (x !== tx) { tiles[y][x] = { type: 'corridor' }; x += Math.sign(tx - x) }
    while (y !== ty) { tiles[y][x] = { type: 'corridor' }; y += Math.sign(ty - y) }
    tiles[y][x] = { type: 'corridor' }
  }
  return tiles
}

function randomFloorTile(tiles: Tile[][], rng: () => number): Vec {
  const h = tiles.length, w = tiles[0].length
  const candidates: Vec[] = []
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (tiles[y][x].type !== 'wall') candidates.push({ x, y })
  return candidates[Math.floor(rng() * candidates.length)]
}

/** Create a fresh deterministic game. */
export function createGame(config: GameConfig): GameState {
  const width = config.width ?? 24
  const height = config.height ?? 18
  const issueCount = config.issueCount ?? 5
  const rng = createRng(config.seed)
  const tiles = generateMap(width, height, rng)
  const playerPos = randomFloorTile(tiles, rng)
  const issues: Issue[] = []
  const used = new Set<string>([`${playerPos.x},${playerPos.y}`])
  for (let i = 0; i < issueCount; i++) {
    let pos = randomFloorTile(tiles, rng)
    let guard = 0
    while (used.has(`${pos.x},${pos.y}`) && guard++ < 100) pos = randomFloorTile(tiles, rng)
    used.add(`${pos.x},${pos.y}`)
    issues.push({
      id: `issue-${i + 1}`,
      title: `Issue #${i + 1}`,
      status: STATUSES[Math.floor(rng() * (STATUSES.length - 1))], // avoid resolved at start
      x: pos.x,
      y: pos.y,
    })
  }
  return { seed: config.seed, width, height, tiles, player: playerPos, issues, turn: 0 }
}

export function tileAt(state: GameState, x: number, y: number): Tile | null {
  if (!inBounds(x, y, state.width, state.height)) return null
  return state.tiles[y][x]
}

export function issueAt(state: GameState, x: number, y: number): Issue | undefined {
  return state.issues.find(i => i.x === x && i.y === y)
}
