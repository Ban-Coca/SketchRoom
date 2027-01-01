export interface BaseShape {
    id: string,
    x: number,
    y: number,
    opacity?: number
}

export interface BoxShape extends BaseShape {
    width: number,
    height: number
}

export type StrokeStyle = 'solid' | 'dashed'
export type TextAlignment = 'left' | 'center' | 'right'

export interface TextStyle {
    bold?: boolean
    italic?: boolean
    textAlign?: TextAlignment
}

export interface ShapeStylePreview {
    fill?: string | null
    stroke?: string
    strokeWidth?: number
    fontColor?: string
    fontSize?: number
    opacity?: number
}

export interface RectShape extends BoxShape {
    type: 'rect';
    fill: string | null
    stroke?: string | null
    strokeWidth?: number
    strokeStyle?: StrokeStyle
}

export interface TextShape extends BoxShape, TextStyle {
    type: 'text';
    text: string,
    fontSize: number,
    fill: string
    fontColor?: string
}

export interface EllipseShape extends BoxShape {
    type: 'ellipse';
    fill: string | null
    stroke?: string | null
    strokeWidth?: number
    strokeStyle?: StrokeStyle
}

export interface TriangleShape extends BoxShape {
    type: 'triangle';
    fill: string | null
    stroke?: string | null
    strokeWidth?: number
    strokeStyle?: StrokeStyle
}

export interface DiamondShape extends BoxShape {
    type: 'diamond';
    fill: string | null
    stroke?: string | null
    strokeWidth?: number
    strokeStyle?: StrokeStyle
}

export interface StickyShape extends BoxShape, TextStyle {
    type: 'sticky'
    text: string
    fill: string | null
    fontSize: number
    fontColor?: string
}

export interface ArrowShape extends BaseShape {
    type: 'arrow';
    points: number[],
    stroke: string,
    strokeWidth: number
    strokeStyle?: StrokeStyle
}

export interface FreedrawShape extends BaseShape {
    type: 'freedraw';
    points: number[],
    stroke: string,
    strokeWidth: number
    strokeStyle?: StrokeStyle
}

export type Shape = RectShape | TextShape | EllipseShape | TriangleShape | DiamondShape | ArrowShape | FreedrawShape | StickyShape

export interface BoardState {
  shapes: Record<string, Shape>
  order: string[]
  view?: ViewState
}

export interface ViewState {
  x: number
  y: number
  scale: number
}

export type Tool = 'select' | 'rect' | 'text' | 'ellipse' | 'triangle' | 'diamond' | 'arrow' | 'freedraw' | 'sticky'

export type Role = 'OWNER' | 'EDITOR' | 'VIEWER'