export type IssueStatus = 'open' | 'in-progress' | 'blocked' | 'resolved'

export interface Issue {
  id: string
  title: string
  status: IssueStatus
  /** tile coords of the issue's anchor */
  x: number
  y: number
}

export type TileType = 'floor' | 'wall' | 'corridor'

export interface Tile {
  type: TileType
}

export interface Vec { x: number; y: number }

export interface Player {
  x: number
  y: number
}

export interface GameState {
  seed: number
  width: number
  height: number
  tiles: Tile[][]
  player: Player
  issues: Issue[]
  turn: number
}

export interface GameConfig {
  seed: number
  width?: number
  height?: number
  issueCount?: number
}
