export interface BaseShape {
    id: string,
    x: number,
    y: number,
    width: number,
    height: number
}

export interface RectShape extends BaseShape {
    type: 'rect'
    fill: string
}

export interface TextShape extends BaseShape {
    type: 'text',
    text: string,
    fontSize: number
    fill: string
}

export type Shape = RectShape | TextShape

export interface BoardState {
  shapes: Record<string, Shape>
  order: string[]
}

export interface ViewState {
  x: number
  y: number
  scale: number
}

export type Tool = 'select' | 'rect' | 'text'