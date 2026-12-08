import { Stage, Layer, Rect, Circle, Star, Shape } from "react-konva";
import { useEffect, useRef, useState } from "react";
import type Konva from "konva"

const INITIAL_SHAPES = [
  { id: 'rect-1', type: 'rect', x: 80, y: 60, width: 120, height: 80, fill: '#FF6B6B', rotation: 5 },
  { id: 'circle-1', type: 'circle', x: 350, y: 120, radius: 50, fill: '#4ECDC4' },
  { id: 'rect-2', type: 'rect', x: 600, y: -80, width: 90, height: 90, fill: '#45B7D1', rotation: -10 },
  { id: 'star-1', type: 'star', x: -150, y: 250, numPoints: 5, innerRadius: 20, outerRadius: 45, fill: '#FFE66D' },
  { id: 'circle-2', type: 'circle', x: -400, y: -200, radius: 65, fill: '#DDA0DD' },
  { id: 'rect-3', type: 'rect', x: 200, y: -350, width: 140, height: 60, fill: '#98D8C8', rotation: 15 },
  { id: 'star-2', type: 'star', x: 500, y: 300, numPoints: 6, innerRadius: 25, outerRadius: 55, fill: '#F7DC6F' },
  { id: 'circle-3', type: 'circle', x: -300, y: 450, radius: 40, fill: '#82E0AA' },
  { id: 'rect-4', type: 'rect', x: -550, y: 100, width: 100, height: 100, fill: '#F1948A', rotation: -20 },
  { id: 'star-3', type: 'star', x: 750, y: -250, numPoints: 5, innerRadius: 30, outerRadius: 60, fill: '#AED6F1' },
  { id: 'circle-4', type: 'circle', x: 100, y: 550, radius: 55, fill: '#D2B4DE' },
];

export default function Canvas(){
    const stageRef = useRef<Konva.Stage | null>(null)
    const [shapes, setShapes] = useState(INITIAL_SHAPES)
    const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
    const scaleBy = 1.05

    useEffect(function() {
        function handleResize() {
            setSize({ width: window.innerWidth, height: window.innerHeight })
        }

        window.addEventListener("resize", handleResize)
        return function() {
            window.removeEventListener("resize", handleResize)
        }
    }, [])

    const handleWheel = function(e: Konva.KonvaEventObject<WheelEvent>) {
        e.evt.preventDefault();
        const stage = stageRef.current;
        if (!stage) return;

        const oldScale = stage.scaleX();
        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        const mousePointTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
        };

        let direction = e.evt.deltaY > 0 ? -1 : 1;
        if (e.evt.ctrlKey) { direction = -direction; }
        let newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
        newScale = Math.max(0.1, Math.min(10, newScale));
        stage.scale({ x: newScale, y: newScale });
        stage.position({
            x: pointer.x - mousePointTo.x * newScale,
            y: pointer.y - mousePointTo.y * newScale,
        });
    };

    const handleShapeDragEnd = function(id: string, e: Konva.KonvaEventObject<DragEvent>) {
        const position = e.target.position();
        setShapes(function(currentShapes) {
        return currentShapes.map(function(shape) {
            return shape.id === id
            ? Object.assign({}, shape, position)
            : shape;
        });
        });
    };

    return (
        <Stage ref={stageRef} width={size.width} height={size.height} draggable onWheel={handleWheel}>
            <Layer>
                <Shape
                    listening={false}
                    fill="#ccc"
                    sceneFunc={function(context, shape) {
                        const stage = stageRef.current
                        const scale = stage?.scaleX() ?? 1
                        const stageX = stage?.x() ?? 0
                        const stageY = stage?.y() ?? 0
                        const spacing = Math.max(40, 16 / scale)
                        const startX = Math.floor((-stageX / scale) / spacing) * spacing
                        const endX = Math.ceil(((size.width - stageX) / scale) / spacing) * spacing
                        const startY = Math.floor((-stageY / scale) / spacing) * spacing
                        const endY = Math.ceil(((size.height - stageY) / scale) / spacing) * spacing
                        const radius = 0.6 / scale

                        context.beginPath()
                        for (let x = startX; x <= endX; x += spacing) {
                            for (let y = startY; y <= endY; y += spacing) {
                                context.moveTo(x + radius, y)
                                context.arc(x, y, radius, 0, Math.PI * 2)
                            }
                        }
                        context.fillStrokeShape(shape)
                    }}
                />
                {shapes.map(function(s) {
                    if (s.type === 'rect') 
                        return <Rect 
                                    key={s.id} 
                                    x={s.x} 
                                    y={s.y} 
                                    width={s.width} 
                                    height={s.height} 
                                    fill={s.fill} 
                                    cornerRadius={8} 
                                    rotation={s.rotation||0} 
                                    draggable 
                                    onDragEnd={function(e) { handleShapeDragEnd(s.id, e); }} 
                                    shadowColor="rgba(0,0,0,0.15)" 
                                    shadowBlur={10} 
                                    shadowOffsetY={4} />;
                    
                    if (s.type === 'circle') 
                        return <Circle 
                                    key={s.id} 
                                    x={s.x} y={s.y} 
                                    radius={s.radius} 
                                    fill={s.fill} 
                                    draggable 
                                    onDragEnd={function(e) { handleShapeDragEnd(s.id, e); }} 
                                    shadowColor="rgba(0,0,0,0.15)" 
                                    shadowBlur={10} 
                                    shadowOffsetY={4} />;
                    
                    return <Star 
                                key={s.id} 
                                x={s.x} 
                                y={s.y} 
                                numPoints={s.numPoints ?? 5} 
                                innerRadius={s.innerRadius ?? 20} 
                                outerRadius={s.outerRadius ?? 45} 
                                fill={s.fill} 
                                draggable 
                                onDragEnd={function(e) { handleShapeDragEnd(s.id, e); }} 
                                shadowColor="rgba(0,0,0,0.15)" 
                                shadowBlur={10} 
                                shadowOffsetY={4} />;
                })}
            </Layer>
        </Stage>
    )
}