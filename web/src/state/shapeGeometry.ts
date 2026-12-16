export function getPolygonPoints(type: 'triangle' | 'diamond', width: number, height: number): number[] {
    if (type === 'triangle') return [width / 2, 0, width, height, 0, height]
    return [width / 2, 0, width, height / 2, width / 2, height, 0, height / 2]
}
