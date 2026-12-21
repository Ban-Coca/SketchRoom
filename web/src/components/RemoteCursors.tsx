import { useRemoteCursors } from '../state/presence';
import type { Awareness } from '../state/presence';
import { Layer, Group, Path, Label, Tag, Text } from 'react-konva'

const POINTER = 'M0 0 L0 17 L4.5 13 L7.5 20 L10 19 L7 12 L13 12 Z'

export default function RemoteCursors({ awareness, scale }: { awareness: Awareness; scale: number }) {
  const cursors = useRemoteCursors(awareness)
  const inverse = scale > 0 ? 1 / scale : 1

  return (
    <Layer listening={false}>
      {cursors.map((c) => (
        <Group key={c.clientId} x={c.x} y={c.y} scaleX={inverse} scaleY={inverse}>
          <Path data={POINTER} fill={c.user.color} stroke="white" strokeWidth={1} />
          <Label x={12} y={18}>
            <Tag fill={c.user.color} cornerRadius={4} />
            <Text text={c.user.name} fill="white" fontSize={12} padding={4} />
          </Label>
        </Group>
      ))}
    </Layer>
  )
}