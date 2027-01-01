import { useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import '../App.css'
import Canvas from '../components/Canvas'
import * as boardApi from '../state/board'
import {
  connectBoard,
  createBoardDoc,
  useBoard,
  useConnectionState,
  useUndoState,
} from '../state/board'
import type { BoardDoc, BoardLink } from '../state/board'
import type { Role, ShapeStylePreview, StrokeStyle, TextAlignment, Tool } from '../state/type'
import {
  usePublishIdentity,
  usePresence,
} from '../state/presence'
import type { UserInfo } from '../state/presence'
import type { WebsocketProvider } from 'y-websocket'
import Toolbar from '../components/Toolbar'
import ConnectionIndicator from '../components/ConnectionIndicator'
import OnlineList from '../components/OnlineList'
import { ShareDialog } from '../components/ShareDialog'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/button'
import { getBoard } from '@/api/boards'
import ShapeColorControl from '../components/ShapeColorControl'
import ShapeRangeControl from '../components/ShapeRangeControl'
import StrokeStyleControl from '../components/StrokeStyleControl'
import TextStyleControl from '../components/TextStyleControl'
import LayerOrderControl from '../components/LayerOrderControl'
import type { Shape } from '../state/type'

type SidebarNavItem = {
  label: string
  href: string
  icon: ReactNode
}

const sidebarNavItems: SidebarNavItem[] = [
  {
    label: 'Board',
    href: '/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
]

type BoardAppProps = {
  identity: UserInfo
  boardId: string
  title: string
  role: Role
}

type EditorProps = {
  board: BoardDoc
  provider: WebsocketProvider
  identity: UserInfo
  boardId: string
  title: string
  canEdit: boolean
}

export function BoardApp({ identity, boardId, title, role }: BoardAppProps) {
  const [board] = useState(() => createBoardDoc())
  const [link, setLink] = useState<BoardLink | null>(null)
  const [currentRole, setCurrentRole] = useState(role)
  const canEdit = currentRole !== 'VIEWER'
  const { logout } = useAuth()
  const [noAccess, setNoAccess] = useState(false)

  const onSignedOut = useCallback(() => { void logout() }, [logout])
  const onNoAccess = useCallback(() => setNoAccess(true), [])
  const onRoleChanged = useCallback(() => {
    getBoard(boardId)
      .then((updatedBoard) => {
        setCurrentRole(updatedBoard.role)
        setNoAccess(false)
      })
      .catch(() => setNoAccess(true))
  }, [boardId])

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { board, boardApi })
  })

  useEffect(() => {
    let cancelled = false
    const l = connectBoard(board, boardId, identity.id, canEdit)

    Promise.race([
      l.persistence?.whenSynced,
      new Promise((resolve) => setTimeout(resolve, 3000))
    ]).then(() => {
      if(!cancelled) setLink(l)
    })

    return () => {
      cancelled = true
      l.destroy()
      setLink(null)
    }

  }, [board, identity, boardId, canEdit])

  useEffect(() => {
    if (!link) return
    const { provider } = link

    const onClosed = ({ code }: { code: number }) => {
      if (code === 4401) onSignedOut()
      if (code === 4404) onNoAccess()
    }
    const onDropped = (event: CloseEvent | null) => {
      if (event?.code === 1012) onRoleChanged()
    }

    provider.on('closed', onClosed)
    provider.on('connection-close', onDropped)
    return () => {
      provider.off('closed', onClosed)
      provider.off('connection-close', onDropped)
    }
  }, [link, onSignedOut, onNoAccess, onRoleChanged])

  if (noAccess) {
    return (
      <div className="loading loading--error" role="alert">
        <span className="status-icon" aria-hidden="true">!</span>
        <span>Board unavailable</span>
      </div>
    )
  }
  if (!link) {
    return (
      <div className="loading" role="status" aria-label="Loading board">
        <span className="status-spinner" aria-hidden="true" />
        <span className="status-copy">Loading board…</span>
      </div>
    )
  }
  return <Editor board={board} provider={link.provider} identity={identity} boardId={boardId} title={title} canEdit={canEdit} />
}

function Editor({ board, provider, identity, boardId, title, canEdit }: EditorProps) {
  const { logout } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('sketchroom-sidebar-collapsed') === 'true',
  )
  const [tool, setTool] = useState<Tool>('select')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stylePreview, setStylePreview] = useState<{ shapeId: string; styles: ShapeStylePreview } | null>(null)
  const state = useBoard(board)
  const { canUndo, canRedo } = useUndoState(board)
  const connection = useConnectionState(provider)
  const awareness = provider.awareness
  usePublishIdentity(awareness, identity)
  const peers = usePresence(awareness, identity.id)
  const selectedShape = selectedId ? state.shapes[selectedId] : undefined
  const fillShape = selectedShape && isFillStyleShape(selectedShape) ? selectedShape : undefined
  const strokeShape = selectedShape && isStrokeStyleShape(selectedShape) ? selectedShape : undefined
  const fontColorShape = selectedShape && isFontColorShape(selectedShape) ? selectedShape : undefined
  const opacityShape = selectedShape

  const updateStylePreview = useCallback((styles: ShapeStylePreview | null) => {
    if (!selectedId) return
    if (styles === null) {
      setStylePreview(null)
      return
    }

    setStylePreview((current) => ({
      shapeId: selectedId,
      styles: {
        ...(current?.shapeId === selectedId ? current.styles : {}),
        ...styles,
      },
    }))
  }, [selectedId])
  const handleFillPreview = useCallback((fill: string | null) => {
    updateStylePreview(fill === null ? null : { fill })
  }, [updateStylePreview])
  const handleStrokePreview = useCallback((stroke: string | null) => {
    updateStylePreview(stroke === null ? null : { stroke })
  }, [updateStylePreview])
  const handleFontColorPreview = useCallback((fontColor: string | null) => {
    updateStylePreview(fontColor === null ? null : { fontColor })
  }, [updateStylePreview])
  const handleStrokeWidthPreview = useCallback((strokeWidth: number | null) => {
    updateStylePreview(strokeWidth === null ? null : { strokeWidth })
  }, [updateStylePreview])
  const handleFontSizePreview = useCallback((fontSize: number | null) => {
    updateStylePreview(fontSize === null ? null : { fontSize })
  }, [updateStylePreview])
  const handleOpacityPreview = useCallback((opacity: number | null) => {
    updateStylePreview(opacity === null ? null : { opacity })
  }, [updateStylePreview])

  const handleFillChange = useCallback((fill: string | null) => {
    if (!canEdit || !selectedId) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { fill })
  }, [board, canEdit, selectedId])
  const handleStrokeChange = useCallback((stroke: string | null) => {
    if (!canEdit || !selectedId || stroke === null) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { stroke })
  }, [board, canEdit, selectedId])
  const handleStrokeWidthChange = useCallback((strokeWidth: number) => {
    if (!canEdit || !selectedId) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { strokeWidth })
  }, [board, canEdit, selectedId])
  const handleStrokeStyleChange = useCallback((strokeStyle: StrokeStyle) => {
    if (!canEdit || !selectedId) return
    const shape = state.shapes[selectedId]
    if (!shape || !isStrokeStyleShape(shape) || (shape.strokeStyle ?? 'solid') === strokeStyle) return
    boardApi.updateShape(board, selectedId, { strokeStyle })
  }, [board, canEdit, selectedId, state])
  const handleFontColorChange = useCallback((fontColor: string | null) => {
    if (!canEdit || !selectedId || fontColor === null) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { fontColor })
  }, [board, canEdit, selectedId])
  const handleFontSizeChange = useCallback((fontSize: number) => {
    if (!canEdit || !selectedId) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { fontSize })
  }, [board, canEdit, selectedId])
  const handleOpacityChange = useCallback((opacity: number) => {
    if (!canEdit || !selectedId) return
    setStylePreview(null)
    boardApi.updateShape(board, selectedId, { opacity })
  }, [board, canEdit, selectedId])
  const handleTextStyleChange = useCallback((changes: { bold?: boolean; italic?: boolean; textAlign?: TextAlignment }) => {
    if (!canEdit || !selectedId) return
    boardApi.updateShape(board, selectedId, changes)
  }, [board, canEdit, selectedId])
  const handleBringToFront = useCallback(() => {
    if (!canEdit || !selectedId) return
    boardApi.bringToFront(board, selectedId)
  }, [board, canEdit, selectedId])
  const handleSendToBack = useCallback(() => {
    if (!canEdit || !selectedId) return
    boardApi.sendToBack(board, selectedId)
  }, [board, canEdit, selectedId])

  useEffect(() => {
    localStorage.setItem('sketchroom-sidebar-collapsed', String(sidebarCollapsed))
  }, [sidebarCollapsed])

  useEffect(() => {
    // Remote board updates can invalidate this local selection.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (selectedId && !state.shapes[selectedId]) setSelectedId(null)
  }, [state, selectedId])

  function handleToolChange(nextTool: Tool) {
    if (!canEdit && nextTool !== 'select') return
    setStylePreview(null)
    setTool(nextTool)
    if (nextTool !== 'select') setSelectedId(null)
  }

  function handleUndo() {
    if (canEdit) board.undoManager.undo()
  }

  function handleRedo() {
    if (canEdit) board.undoManager.redo()
  }

  const activeTool = canEdit ? tool : 'select'

  return (
    <div className="editor-shell">
      <header className="topbar">
        <span className="board-name">{title}</span>
        {!canEdit && <span className="viewer-badge">Viewer</span>}
        <span className="topbar-spacer" />
        {canEdit && <ShareDialog boardId={boardId} />}
        <ConnectionIndicator state={connection}/>
        <OnlineList peers={peers} />
        <span className="workspace-label">Design workspace</span>
      </header>
      <main className="editor-main">
        <aside
          className={`editor-sidebar${sidebarCollapsed ? ' is-collapsed' : ''}`}
          aria-label="Workspace sidebar"
        >
          <div className="sidebar-heading">
            {!sidebarCollapsed && (
              <div className="brand">
                <span className="brand-mark" aria-hidden="true" />
                <span>SketchRoom</span>
              </div>
            )}
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
              aria-controls="editor-sidebar-navigation"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                {sidebarCollapsed
                  ? <path d="m9 5 7 7-7 7" />
                  : <path d="m15 5-7 7 7 7" />}
              </svg>
            </button>
          </div>
          <nav id="editor-sidebar-navigation" className="sidebar-navigation" aria-label="Workspace navigation">
            {sidebarNavItems.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className={`sidebar-nav-item${item.href === '/' ? ' is-current' : ''}`}
                aria-label={item.label}
                aria-current={item.href === '/' ? 'page' : undefined}
                title={item.label}
              >
                {item.icon}
                <span className="sidebar-label">{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <Button
              variant="ghost"
              size="sm"
              className="sidebar-logout"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
              <span className="sidebar-label">Log out</span>
            </Button>
          </div>
        </aside>
        <Toolbar
          tool={activeTool}
          canEdit={canEdit}
          onToolChange={handleToolChange}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
        />
        <section className="canvas-panel" aria-label="Drawing canvas">
          {canEdit && (fillShape || strokeShape || fontColorShape || opacityShape) && (
            <div className="shape-style-controls" aria-label="Shape styles">
              {fillShape && (
                <ShapeColorControl
                  key={`${fillShape.id}-fill`}
                  id="fill"
                  label="Fill"
                  value={fillShape.fill}
                  defaultColor="#60a5fa"
                  noneLabel="No fill"
                  onChange={handleFillChange}
                  onPreview={handleFillPreview}
                />
              )}
              {strokeShape && (
                <ShapeColorControl
                  key={`${strokeShape.id}-stroke`}
                  id="stroke"
                  label="Stroke"
                  value={strokeShape.stroke ?? null}
                  defaultColor="#3b82f6"
                  onChange={handleStrokeChange}
                  onPreview={handleStrokePreview}
                />
              )}
              {strokeShape && (
                <ShapeRangeControl
                  key={`${strokeShape.id}-width-${strokeShape.strokeWidth ?? (strokeShape.type === 'arrow' || strokeShape.type === 'freedraw' ? 3 : 2)}`}
                  id="stroke-width"
                  label="Stroke width"
                  value={strokeShape.strokeWidth ?? (strokeShape.type === 'arrow' || strokeShape.type === 'freedraw' ? 3 : 2)}
                  min={1}
                  max={20}
                  unit="px"
                  onCommit={handleStrokeWidthChange}
                  onPreview={handleStrokeWidthPreview}
                />
              )}
              {strokeShape && (
                <StrokeStyleControl
                  value={strokeShape.strokeStyle ?? 'solid'}
                  onChange={handleStrokeStyleChange}
                />
              )}
              {fontColorShape && (
                <ShapeColorControl
                  key={`${fontColorShape.id}-font-color`}
                  id="font"
                  label="Font"
                  value={fontColorShape.fontColor ?? (fontColorShape.type === 'text' ? fontColorShape.fill : '#1f2937')}
                  defaultColor={fontColorShape.fontColor ?? (fontColorShape.type === 'text' ? fontColorShape.fill : '#1f2937')}
                  onChange={handleFontColorChange}
                  onPreview={handleFontColorPreview}
                />
              )}
              {fontColorShape && (
                <ShapeRangeControl
                  key={`${fontColorShape.id}-font-size-${fontColorShape.fontSize}`}
                  id="font-size"
                  label="Font size"
                  value={fontColorShape.fontSize}
                  min={8}
                  max={96}
                  unit="px"
                  onCommit={handleFontSizeChange}
                  onPreview={handleFontSizePreview}
                />
              )}
              {fontColorShape && (
                <TextStyleControl
                  bold={fontColorShape.bold ?? false}
                  italic={fontColorShape.italic ?? false}
                  textAlign={fontColorShape.textAlign ?? 'left'}
                  onChange={handleTextStyleChange}
                />
              )}
              {opacityShape && (
                <ShapeRangeControl
                  key={`${opacityShape.id}-opacity-${opacityShape.opacity ?? 100}`}
                  id="opacity"
                  label="Opacity"
                  value={opacityShape.opacity ?? 100}
                  min={0}
                  max={100}
                  unit="%"
                  onCommit={handleOpacityChange}
                  onPreview={handleOpacityPreview}
                />
              )}
              {opacityShape && (
                <LayerOrderControl
                  canBringToFront={state.order.indexOf(opacityShape.id) < state.order.length - 1}
                  canSendToBack={state.order.indexOf(opacityShape.id) > 0}
                  onBringToFront={handleBringToFront}
                  onSendToBack={handleSendToBack}
                />
              )}
            </div>
          )}
          <Canvas
            board={board}
            canEdit={canEdit}
            tool={activeTool}
            onToolChange={handleToolChange}
            selectedId={selectedId}
            onSelectedIdChange={setSelectedId}
            state={state}
            undo={handleUndo}
            redo={handleRedo}
            awareness={awareness}
            stylePreview={stylePreview}
          />
          <div className="canvas-hint">Scroll to zoom <span aria-hidden="true">·</span> Drag to pan</div>
        </section>
      </main>
    </div>
  )
}

function isFillStyleShape(shape: Shape): shape is Extract<Shape, { type: 'rect' | 'ellipse' | 'triangle' | 'diamond' | 'sticky' }> {
  return shape.type === 'rect'
    || shape.type === 'ellipse'
    || shape.type === 'triangle'
    || shape.type === 'diamond'
    || shape.type === 'sticky'
}

function isStrokeStyleShape(shape: Shape): shape is Extract<Shape, { type: 'rect' | 'ellipse' | 'triangle' | 'diamond' | 'arrow' | 'freedraw' }> {
  return shape.type === 'rect'
    || shape.type === 'ellipse'
    || shape.type === 'triangle'
    || shape.type === 'diamond'
    || shape.type === 'arrow'
    || shape.type === 'freedraw'
}

function isFontColorShape(shape: Shape): shape is Extract<Shape, { type: 'text' | 'sticky' }> {
  return shape.type === 'text' || shape.type === 'sticky'
}
