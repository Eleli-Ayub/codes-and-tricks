import { useCallback, useRef } from 'react'
import './Field.css'

export type MarkerRole = 'defender' | 'runner' | 'umpire'

export interface Marker {
  id: string
  label: string
  role: MarkerRole
  position: {
    x: number
    y: number
  }
  color: string
}

export interface FieldPosition {
  x: number
  y: number
}

interface FieldProps {
  defenders: Marker[]
  runners: Marker[]
  umpires: Marker[]
  ballTarget: FieldPosition | null
  onMarkerPositionChange: (id: string, role: MarkerRole, position: FieldPosition) => void
  onBallTargetChange: (position: FieldPosition | null) => void
  showLabels: boolean
  drawingMode: boolean
  drawings: FieldPosition[][]
  onDrawingStart: (point: FieldPosition) => void
  onDrawingMove: (point: FieldPosition) => void
  onDrawingEnd: () => void
}

interface DragState {
  id: string
  role: MarkerRole
  pointerId: number
  offsetX: number
  offsetY: number
}

const FIELD_SIZE_CM = 1800
const BATTER_BOX_CM = 300
const FAIR_SIZE_CM = FIELD_SIZE_CM - BATTER_BOX_CM
const INFIELD_EDGE_CM = 1300
const BASE_SIZE_CM = 60
const NO_HIT_LINE_CM = 450

const toPct = (cm: number) => (cm / FIELD_SIZE_CM) * 100

const FAIR_SIZE = toPct(FAIR_SIZE_CM)
const BATTER_BOX_SIZE = toPct(BATTER_BOX_CM)
const BASE_SIZE = toPct(BASE_SIZE_CM)
const INFIELD_EDGE = toPct(INFIELD_EDGE_CM)
const NO_HIT_LINE = toPct(NO_HIT_LINE_CM)

const firstBaseRect = {
  x: FAIR_SIZE - BASE_SIZE,
  y: FAIR_SIZE - INFIELD_EDGE - BASE_SIZE,
}

const firstBaseFoulRect = {
  x: FAIR_SIZE,
  y: FAIR_SIZE - INFIELD_EDGE - BASE_SIZE,
}

const secondBaseRect = {
  x: FAIR_SIZE - INFIELD_EDGE - BASE_SIZE,
  y: FAIR_SIZE - INFIELD_EDGE - BASE_SIZE,
}

const thirdBaseRect = {
  x: FAIR_SIZE - INFIELD_EDGE - BASE_SIZE,
  y: FAIR_SIZE - BASE_SIZE,
}

const homeCorner = { x: FAIR_SIZE, y: FAIR_SIZE }
const firstBaseCorner = { x: FAIR_SIZE, y: FAIR_SIZE - INFIELD_EDGE }
const secondBaseCorner = { x: FAIR_SIZE - INFIELD_EDGE, y: FAIR_SIZE - INFIELD_EDGE }
const thirdBaseCorner = { x: FAIR_SIZE - INFIELD_EDGE, y: FAIR_SIZE }

const BaseLabelData = [
  {
    text: '1',
    x: firstBaseRect.x + BASE_SIZE / 2,
    y: firstBaseRect.y + BASE_SIZE / 2,
  },
  {
    text: '2',
    x: secondBaseRect.x + BASE_SIZE / 2,
    y: secondBaseRect.y + BASE_SIZE / 2,
  },
  {
    text: '3',
    x: thirdBaseRect.x + BASE_SIZE / 2,
    y: thirdBaseRect.y + BASE_SIZE / 2,
  },
]

const fairHomeRect = {
  x: FAIR_SIZE - BASE_SIZE,
  y: FAIR_SIZE - BASE_SIZE,
}

const foulHomeRect = {
  x: FAIR_SIZE - BASE_SIZE,
  y: FAIR_SIZE,
}

const BATTER_BOX_ORIGIN = {
  x: FAIR_SIZE,
  y: FAIR_SIZE,
}

const batterOrigin = {
  x: (BATTER_BOX_ORIGIN.x + BATTER_BOX_SIZE / 2) / 100,
  y: (BATTER_BOX_ORIGIN.y + BATTER_BOX_SIZE / 2) / 100,
}

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max)

const Field = ({
  defenders,
  runners,
  umpires,
  ballTarget,
  onMarkerPositionChange,
  onBallTargetChange,
  showLabels,
  drawingMode,
  drawings,
  onDrawingStart,
  onDrawingMove,
  onDrawingEnd,
}: FieldProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const dragState = useRef<DragState | null>(null)
  const didDrag = useRef(false)
  const drawingPointerId = useRef<number | null>(null)
  const isDrawingActive = useRef(false)


  const beginDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>, marker: Marker) => {
      event.preventDefault()
      event.stopPropagation()

      const container = containerRef.current
      if (!container) {
        return
      }

      didDrag.current = false

      const rect = container.getBoundingClientRect()
      const markerX = marker.position.x * rect.width
      const markerY = marker.position.y * rect.height

      dragState.current = {
        id: marker.id,
        role: marker.role,
        pointerId: event.pointerId,
        offsetX: event.clientX - rect.left - markerX,
        offsetY: event.clientY - rect.top - markerY,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [],
  )

  const continueDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = dragState.current
      const container = containerRef.current
      if (!state || event.pointerId !== state.pointerId || !container) {
        return
      }

      const rect = container.getBoundingClientRect()
      const x = clamp((event.clientX - rect.left - state.offsetX) / rect.width)
      const y = clamp((event.clientY - rect.top - state.offsetY) / rect.height)

      onMarkerPositionChange(state.id, state.role, { x, y })
      didDrag.current = true
    },
    [onMarkerPositionChange],
  )

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragState.current
    if (!state || event.pointerId !== state.pointerId) {
      return
    }

    dragState.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (didDrag.current) {
      requestAnimationFrame(() => {
        didDrag.current = false
      })
    }
  }, [])

  const handleFieldClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (drawingMode || isDrawingActive.current) {
        return
      }
      const container = containerRef.current
      if (!container) {
        return
      }

      const target = event.target as HTMLElement
      if (target.dataset.markerId || target.closest('[data-marker-id]')) {
        return
      }
      if (didDrag.current) {
        didDrag.current = false
        return
      }

      const rect = container.getBoundingClientRect()
      const x = clamp((event.clientX - rect.left) / rect.width)
      const y = clamp((event.clientY - rect.top) / rect.height)
      onBallTargetChange({ x, y })
    },
    [onBallTargetChange],
  )

  const handleFieldDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (drawingMode || isDrawingActive.current) {
        return
      }
      const target = event.target as HTMLElement
      if (target.dataset.markerId || target.closest('[data-marker-id]')) {
        return
      }
      if (didDrag.current) {
        didDrag.current = false
        return
      }
      event.preventDefault()
      onBallTargetChange(null)
    },
    [onBallTargetChange],
  )

  const renderMarker = (marker: Marker) => (
    <div
      key={marker.id}
      className={`marker marker-${marker.role}`}
      data-marker-id={marker.id}
      style={{
        left: `${marker.position.x * 100}%`,
        top: `${marker.position.y * 100}%`,
        background: marker.color,
      }}
      onPointerDown={(event) => beginDrag(event, marker)}
      onPointerMove={continueDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {marker.role === 'defender' || marker.role === 'umpire' ? (
        <span className="marker-label">{marker.label}</span>
      ) : null}
    </div>
  )

  const getRelativePoint = (event: React.PointerEvent | React.MouseEvent): FieldPosition | null => {
    const container = containerRef.current
    if (!container) {
      return null
    }
    const rect = container.getBoundingClientRect()
    return {
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / rect.height),
    }
  }

  const handleDrawingPointerDown = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (!drawingMode) {
        return
      }
      const point = getRelativePoint(event)
      if (!point) {
        return
      }
      drawingPointerId.current = event.pointerId
      didDrag.current = true
      isDrawingActive.current = true
      onDrawingStart(point)
      event.currentTarget.setPointerCapture(event.pointerId)
      event.preventDefault()
      event.stopPropagation()
    },
    [drawingMode, onDrawingStart],
  )

  const handleDrawingPointerMove = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (!drawingMode || drawingPointerId.current !== event.pointerId) {
        return
      }
      const point = getRelativePoint(event)
      if (!point) {
        return
      }
      onDrawingMove(point)
      event.preventDefault()
      event.stopPropagation()
    },
    [drawingMode, onDrawingMove],
  )

  const handleDrawingPointerUp = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (drawingPointerId.current !== event.pointerId) {
        return
      }
      event.currentTarget.releasePointerCapture(event.pointerId)
      drawingPointerId.current = null
      didDrag.current = false
      isDrawingActive.current = false
      onDrawingEnd()
      event.preventDefault()
      event.stopPropagation()
    },
    [onDrawingEnd],
  )

  return (
    <div
      ref={containerRef}
      className="field"
      onClick={handleFieldClick}
      onDoubleClick={handleFieldDoubleClick}
      style={{ cursor: drawingMode ? 'crosshair' : undefined, touchAction: drawingMode ? 'none' : 'auto' }}
    >
      <svg className="field-diagram" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="fairSurface" x1="0" y1="0" x2="0.8" y2="0.8">
            <stop offset="0%" stopColor="#f5d548" />
            <stop offset="100%" stopColor="#edc426" />
          </linearGradient>
          <linearGradient id="cornerAccent" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5d548" />
            <stop offset="100%" stopColor="#f1c72a" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="#f4f4f4" />
        <rect x="0" y="0" width={FAIR_SIZE} height={FAIR_SIZE} fill="url(#fairSurface)" />
        <path
          d={`M ${FAIR_SIZE} ${FAIR_SIZE} L ${FAIR_SIZE - NO_HIT_LINE} ${FAIR_SIZE} L ${FAIR_SIZE} ${FAIR_SIZE - NO_HIT_LINE} Z`}
          fill="rgba(255, 255, 255, 0.22)"
        />
        <rect
          x={FAIR_SIZE}
          y="0"
          width={BATTER_BOX_SIZE}
          height={FAIR_SIZE}
          fill="#f4f4f4"
        />
        <rect x="0" y={FAIR_SIZE} width="100" height={BATTER_BOX_SIZE} fill="#f4f4f4" />
        <rect
          x={FAIR_SIZE}
          y={FAIR_SIZE}
          width={BATTER_BOX_SIZE}
          height={BATTER_BOX_SIZE}
          fill="url(#cornerAccent)"
        />
        <rect
          x={firstBaseRect.x}
          y={firstBaseRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f8f8f8"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        <rect
          x={firstBaseFoulRect.x}
          y={firstBaseFoulRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f5d548"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        <rect
          x={secondBaseRect.x}
          y={secondBaseRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f8f8f8"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        <rect
          x={thirdBaseRect.x}
          y={thirdBaseRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f8f8f8"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        <rect
          x={fairHomeRect.x}
          y={fairHomeRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f8f8f8"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        <rect
          x={foulHomeRect.x}
          y={foulHomeRect.y}
          width={BASE_SIZE}
          height={BASE_SIZE}
          fill="#f8f8f8"
          stroke="#c2c2c2"
          strokeWidth="0.35"
        />
        {showLabels &&
          BaseLabelData.map((base) => (
            <text
              key={base.text}
              x={base.x}
              y={base.y + 1.2}
              fontSize="3.6"
              fontWeight="700"
              fill="#2e2f33"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {base.text}
            </text>
          ))}
        <polyline
          points={`${homeCorner.x},${homeCorner.y} ${firstBaseCorner.x},${firstBaseCorner.y} ${secondBaseCorner.x},${secondBaseCorner.y} ${thirdBaseCorner.x},${thirdBaseCorner.y} ${homeCorner.x},${homeCorner.y}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="0.6"
        />
        <line
          x1={homeCorner.x}
          y1={homeCorner.y - NO_HIT_LINE}
          x2={homeCorner.x - NO_HIT_LINE}
          y2={homeCorner.y}
          stroke="#ffffff"
          strokeWidth="1"
        />
        {showLabels && (
          <>
            <text
              x={FAIR_SIZE / 2}
              y={FAIR_SIZE + BATTER_BOX_SIZE / 2}
              fontSize="4"
              fontWeight="600"
              fill="#2e2f33"
              letterSpacing="0.1em"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              FOUL TERRITORY
            </text>
            <text
              x={FAIR_SIZE + BATTER_BOX_SIZE / 2}
              y={FAIR_SIZE / 2}
              fontSize="4"
              fontWeight="600"
              fill="#2e2f33"
              letterSpacing="0.1em"
              transform={`rotate(90 ${FAIR_SIZE + BATTER_BOX_SIZE / 2} ${FAIR_SIZE / 2})`}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              FOUL TERRITORY
            </text>
          </>
        )}
        {ballTarget && (
          <g className="ball-path">
            <line
              x1={batterOrigin.x * 100}
              y1={batterOrigin.y * 100}
              x2={ballTarget.x * 100}
              y2={ballTarget.y * 100}
              stroke="#ffde59"
              strokeWidth="1.6"
              strokeDasharray="2"
            />
            <circle
              cx={ballTarget.x * 100}
              cy={ballTarget.y * 100}
              r="2"
              fill="#ffde59"
              stroke="#c6a727"
              strokeWidth="0.4"
            />
          </g>
        )}
      </svg>
      <svg
        className="drawing-layer"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{ pointerEvents: drawingMode ? 'auto' : 'none', touchAction: 'none' }}
        onPointerDown={handleDrawingPointerDown}
        onPointerMove={handleDrawingPointerMove}
        onPointerUp={handleDrawingPointerUp}
        onPointerCancel={handleDrawingPointerUp}
        onClickCapture={(event) => {
          if (drawingMode || isDrawingActive.current) {
            event.stopPropagation()
            event.preventDefault()
          }
        }}
      >
        {drawings.map((path, index) => (
          <polyline
            key={index}
            points={path.map((point) => `${point.x * 100},${point.y * 100}`).join(' ')}
            fill="none"
            stroke="#ff0000"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.85}
          />
        ))}
      </svg>

      <div className="marker-layer" style={{ pointerEvents: drawingMode ? 'none' : 'auto' }}>
        {[...defenders, ...runners, ...umpires].map(renderMarker)}
      </div>
    </div>
  )
}

export default Field
