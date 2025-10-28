import { useEffect, useState } from 'react'
import Field from './components/Field'
import type { FieldPosition, Marker, MarkerRole } from './components/Field'
import './App.css'

type BaseName = 'first' | 'second' | 'third'
type DrawPath = FieldPosition[]
type Mode = 'coach' | 'training' | 'umpire'

const BASE_LABELS: Record<BaseName, string> = {
  first: '1B',
  second: '2B',
  third: '3B',
}

const FIELD_SIZE_CM = 1800
const FAIR_SIZE_CM = 1500
const INFIELD_EDGE_CM = 1300
const BATTER_BOX_CM = 300
const BASE_SIZE_CM = 60
const FEMALE_COLOR = '#f782be'
const DEFENDER_GRADIENT = 'linear-gradient(135deg, #63b3ed, #2b6cd8)'
const BATTER_BOX_CENTER = {
  x: FAIR_SIZE_CM + BATTER_BOX_CM / 2,
  y: FAIR_SIZE_CM + BATTER_BOX_CM / 2,
}

const toNorm = (xCm: number, yCm: number): FieldPosition => ({
  x: xCm / FIELD_SIZE_CM,
  y: yCm / FIELD_SIZE_CM,
})

const BASE_POSITIONS: Record<BaseName, FieldPosition> = {
  first: toNorm(FAIR_SIZE_CM - BASE_SIZE_CM / 2, FAIR_SIZE_CM - INFIELD_EDGE_CM - BASE_SIZE_CM / 2),
  second: toNorm(
    FAIR_SIZE_CM - INFIELD_EDGE_CM - BASE_SIZE_CM / 2,
    FAIR_SIZE_CM - INFIELD_EDGE_CM - BASE_SIZE_CM / 2,
  ),
  third: toNorm(FAIR_SIZE_CM - INFIELD_EDGE_CM - BASE_SIZE_CM / 2, FAIR_SIZE_CM - BASE_SIZE_CM / 2),
}

const cloneMarkers = (markers: Marker[]) =>
  markers.map((marker) => ({
    ...marker,
    position: { ...marker.position },
  }))

const initialDefenders: Marker[] = [
  {
    id: 'D1',
    label: '1B',
    role: 'defender',
    position: toNorm(1320, FAIR_SIZE_CM - INFIELD_EDGE_CM + 60),
    color: FEMALE_COLOR,
  },
  {
    id: 'D2',
    label: '2B',
    role: 'defender',
    position: toNorm(FAIR_SIZE_CM / 2, 80),
    color: DEFENDER_GRADIENT,
  },
  {
    id: 'D3',
    label: 'SS',
    role: 'defender',
    position: toNorm(120, FAIR_SIZE_CM / 2),
    color: DEFENDER_GRADIENT,
  },
  {
    id: 'D4',
    label: '3B',
    role: 'defender',
    position: toNorm(FAIR_SIZE_CM - INFIELD_EDGE_CM + 120, FAIR_SIZE_CM - 200),
    color: FEMALE_COLOR,
  },
  {
    id: 'D5',
    label: 'MF',
    role: 'defender',
    position: toNorm(FAIR_SIZE_CM / 2, FAIR_SIZE_CM / 2),
    color: DEFENDER_GRADIENT,
  },
]

const initialBatter: Marker = {
  id: 'B0',
  label: 'Batter',
  role: 'runner',
  position: toNorm(BATTER_BOX_CENTER.x, BATTER_BOX_CENTER.y),
  color: '#ff8b6a',
}

const initialUmpires: Marker[] = [
  {
    id: 'U1',
    label: 'HP',
    role: 'umpire',
    position: toNorm(1100, FAIR_SIZE_CM + 80),
    color: 'linear-gradient(135deg, #000000, #ffffff)',
  },
  {
    id: 'U2',
    label: '1B',
    role: 'umpire',
    position: toNorm(FAIR_SIZE_CM - 80, FAIR_SIZE_CM - INFIELD_EDGE_CM - 160),
    color: 'linear-gradient(135deg, #000000, #ffffff)',
  },
  {
    id: 'U3',
    label: '2B',
    role: 'umpire',
    position: toNorm(60, 80),
    color: 'linear-gradient(135deg, #000000, #ffffff)',
  },
  {
    id: 'U4',
    label: '3B',
    role: 'umpire',
    position: toNorm(FAIR_SIZE_CM - INFIELD_EDGE_CM - 160, FAIR_SIZE_CM + 60),
    color: 'linear-gradient(135deg, #000000, #ffffff)',
  },
]

const initialLineup = initialDefenders.map((defender) => defender.label)
const initialLineupGender = initialDefenders.map((defender) =>
  defender.label === '1B' || defender.label === '3B' ? 'F' : 'M',
)

const MODES: { id: Mode; label: string }[] = [
  { id: 'coach', label: 'Coach Mode' },
  { id: 'training', label: 'Training Mode' },
  { id: 'umpire', label: 'Umpire Mode' },
]

const getInitials = (name: string, fallback: string) => {
  const trimmed = name.trim()
  if (!trimmed) {
    return fallback
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 3)
      .join('')
  }
  const initials = trimmed
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 3)
    .join('')
  return initials || fallback
}

const App = () => {
  const [defenders, setDefenders] = useState<Marker[]>(cloneMarkers(initialDefenders))
  const [runners, setRunners] = useState<Marker[]>([initialBatter])
  const [umpires, setUmpires] = useState<Marker[]>(cloneMarkers(initialUmpires))
  const [ballTarget, setBallTarget] = useState<FieldPosition | null>(null)
  const [lineup, setLineup] = useState<string[]>(initialLineup)
  const [lineupGender, setLineupGender] = useState<string[]>(initialLineupGender)
  const [showUmpires, setShowUmpires] = useState(false)
  const [showLabels, setShowLabels] = useState(false)
  const [drawingMode, setDrawingMode] = useState(false)
  const [drawings, setDrawings] = useState<DrawPath[]>([])
  const [currentDrawing, setCurrentDrawing] = useState<DrawPath | null>(null)
  const [isLineupCollapsed, setIsLineupCollapsed] = useState(true)
  const [activeMode, setActiveMode] = useState<Mode>('coach')
  const [inning, setInning] = useState(1)
  const [halfInning, setHalfInning] = useState<'top' | 'bottom'>('top')
  const [homeScore, setHomeScore] = useState(0)
  const [awayScore, setAwayScore] = useState(0)

  const handleMarkerPositionChange = (id: string, role: MarkerRole, position: FieldPosition) => {
    switch (role) {
      case 'defender':
        setDefenders((prev) => prev.map((marker) => (marker.id === id ? { ...marker, position } : marker)))
        break
      case 'runner':
        setRunners((prev) =>
          prev.map((marker) => (marker.id === id ? { ...marker, position } : marker)),
        )
        break
      case 'umpire':
        setUmpires((prev) => prev.map((marker) => (marker.id === id ? { ...marker, position } : marker)))
        break
      default:
        break
    }
  }

  const toggleRunner = (base: BaseName) => {
    const runnerId = `R-${base}`
    setRunners((prev) => {
      const existing = prev.filter((runner) => runner.id !== initialBatter.id)
      const exists = existing.some((runner) => runner.id === runnerId)
      if (exists) {
        return [initialBatter, ...existing.filter((runner) => runner.id !== runnerId)]
      }
      return [
        initialBatter,
        ...existing,
        {
          id: runnerId,
          label: `${base.charAt(0).toUpperCase()}${base.slice(1)} Runner`,
          role: 'runner',
          position: BASE_POSITIONS[base],
          color: '#ff8b6a',
        },
      ]
    })
  }

  const resetLayout = () => {
    setDefenders(cloneMarkers(initialDefenders))
    setRunners([initialBatter])
    setUmpires(cloneMarkers(initialUmpires))
    setBallTarget(null)
    setLineup(initialLineup)
    setLineupGender(initialLineupGender)
    setShowUmpires(true)
    setShowLabels(true)
    setDrawingMode(false)
    setDrawings([])
    setCurrentDrawing(null)
  }

  const applyLineup = () => {
    setDefenders((prev) =>
      prev.map((marker, index) => {
        if (marker.role !== 'defender') {
          return marker
        }
        const rawName = lineup[index] ?? ''
        const fallback = initialDefenders[index]?.label ?? marker.label
        const initials = getInitials(rawName, fallback)
        const gender = lineupGender[index] ?? 'M'
        return {
          ...marker,
          label: initials,
          color: gender === 'F' ? FEMALE_COLOR : DEFENDER_GRADIENT,
        }
      }),
    )
  }

  const handleDrawingStart = (point: FieldPosition) => {
    setCurrentDrawing([point])
  }

  const handleDrawingMove = (point: FieldPosition) => {
    setCurrentDrawing((path) => (path ? [...path, point] : [point]))
  }

  const handleDrawingEnd = () => {
    setCurrentDrawing((path) => {
      if (path && path.length > 1) {
        setDrawings((prev) => [...prev, path])
      }
      return null
    })
  }

  const clearDrawings = () => {
    setDrawings([])
    setCurrentDrawing(null)
  }

  const displayedDrawings = currentDrawing ? [...drawings, currentDrawing] : drawings

  useEffect(() => {
    if (!drawingMode) {
      setCurrentDrawing(null)
    }
  }, [drawingMode])

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Baseball5 Field Lab</h1>
      </header>

      <main className="layout">
        <section className="field-panel">
          <div className="legend">
            <span className="legend-item defender">Defender</span>
            <span className="legend-item runner">Runner</span>
            <span className="legend-item umpire">Umpire</span>
          </div>
          <Field
            defenders={defenders}
            runners={runners}
            umpires={showUmpires ? umpires : []}
            ballTarget={ballTarget}
            onMarkerPositionChange={handleMarkerPositionChange}
            onBallTargetChange={setBallTarget}
            showLabels={showLabels}
            drawingMode={drawingMode}
            drawings={displayedDrawings}
            onDrawingStart={handleDrawingStart}
            onDrawingMove={handleDrawingMove}
            onDrawingEnd={handleDrawingEnd}
          />
          <div className="hint">
            Click anywhere on the field to set a batted-ball trajectory. Double-click to clear.
          </div>
        </section>

        <aside className="control-panel">
          <div className="mode-tabs" role="tablist" aria-label="Control modes">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`toggle mode-tab ${activeMode === mode.id ? 'active' : ''}`}
                onClick={() => setActiveMode(mode.id)}
                role="tab"
                aria-selected={activeMode === mode.id}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <section>
            <h2>Base Runners</h2>
            <div className="button-grid runner-buttons">
              {(['first', 'second', 'third'] as BaseName[]).map((base) => {
                const runnerId = `R-${base}`
                const active = runners.some((runner) => runner.id === runnerId)
                return (
                  <button
                    key={base}
                    type="button"
                    className={`toggle ${active ? 'active' : ''}`}
                    onClick={() => toggleRunner(base)}
                    aria-label={`${BASE_LABELS[base]} Runner Toggle`}
                  >
                    {BASE_LABELS[base]}
                  </button>
                )
              })}
            </div>
          </section>

          <section>
            <div className="section-header">
              <h2>Lineup</h2>
              <button
                type="button"
                className="toggle secondary lineup-toggle"
                onClick={() => setIsLineupCollapsed((prev) => !prev)}
              >
                {isLineupCollapsed ? 'Expand Lineup' : 'Collapse Lineup'}
              </button>
            </div>
            {!isLineupCollapsed && (
              <>
                <div className="runner-grid lineup-grid">
                  {initialDefenders.map((defender, index) => (
                    <div key={defender.id} className="lineup-entry">
                      <input
                        id={`lineup-${defender.id}`}
                        type="text"
                        value={lineup[index] ?? ''}
                        placeholder="Player name"
                        onChange={(event) =>
                          setLineup((prev) => {
                            const next = [...prev]
                            next[index] = event.target.value
                            return next
                          })
                        }
                        className="lineup-input"
                      />
                      <div className="gender-toggle">
                        {['M', 'F'].map((gender) => (
                          <button
                            key={gender}
                            type="button"
                            className={`gender-btn ${gender === 'M' ? 'male' : 'female'} ${lineupGender[index] === gender ? 'active' : ''}`}
                            onClick={() =>
                              setLineupGender((prev) => {
                                const next = [...prev]
                                next[index] = gender
                                return next
                              })
                            }
                            aria-pressed={lineupGender[index] === gender}
                          >
                            {gender}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" className="ghost apply-lineup" onClick={applyLineup}>
                  Apply Lineup
                </button>
              </>
            )}
          </section>

          <section>
            <h2>Field Controls</h2>
            <div className="button-grid">
              <button type="button" className="ghost" onClick={resetLayout}>
                Reset Field Layout
              </button>
              <button
                type="button"
                className={`toggle secondary ${showLabels ? 'active' : ''}`}
                onClick={() => setShowLabels((prev) => !prev)}
              >
                {showLabels ? 'Hide' : 'Show'} Field Labels
              </button>
              <button
                type="button"
                className={`toggle secondary ${showUmpires ? 'active' : ''}`}
                onClick={() => setShowUmpires((prev) => !prev)}
              >
                {showUmpires ? 'Hide' : 'Show'} Umpires
              </button>
              <button
                type="button"
                className={`toggle secondary ${drawingMode ? 'active' : ''}`}
                onClick={() => setDrawingMode((prev) => !prev)}
              >
                {drawingMode ? 'Stop' : 'Start'} Drawing
              </button>
              <button type="button" className="ghost" onClick={clearDrawings}>
                Clear Drawings
              </button>
            </div>
          </section>

          <section className="scoreboard-section">
            <h2>Scoreboard</h2>
            <div className="scoreboard">
              <div className="scoreboard-column inning-column">
                <span className="scoreboard-label">Inning</span>
                <div className="number-controls">
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setInning((prev) => Math.min(9, prev + 1))}
                    aria-label="Increase inning"
                  >
                    +
                  </button>
                  <span className="score-value">{inning}</span>
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setInning((prev) => Math.max(1, prev - 1))}
                    aria-label="Decrease inning"
                  >
                    −
                  </button>
                </div>
                <div className="half-toggle">
                  <button
                    type="button"
                    className={`half-btn ${halfInning === 'top' ? 'active' : ''}`}
                    onClick={() => setHalfInning('top')}
                    aria-pressed={halfInning === 'top'}
                  >
                    Top
                  </button>
                  <button
                    type="button"
                    className={`half-btn ${halfInning === 'bottom' ? 'active' : ''}`}
                    onClick={() => setHalfInning('bottom')}
                    aria-pressed={halfInning === 'bottom'}
                  >
                    Bottom
                  </button>
                </div>
              </div>
              <div className="scoreboard-column">
                <span className="scoreboard-label">Away</span>
                <div className="number-controls">
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setAwayScore((prev) => prev + 1)}
                    aria-label="Increase away score"
                  >
                    +
                  </button>
                  <span className="score-value">{awayScore}</span>
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setAwayScore((prev) => Math.max(0, prev - 1))}
                    aria-label="Decrease away score"
                  >
                    −
                  </button>
                </div>
              </div>
              <div className="scoreboard-column">
                <span className="scoreboard-label">Home</span>
                <div className="number-controls">
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setHomeScore((prev) => prev + 1)}
                    aria-label="Increase home score"
                  >
                    +
                  </button>
                  <span className="score-value">{homeScore}</span>
                  <button
                    type="button"
                    className="score-btn"
                    onClick={() => setHomeScore((prev) => Math.max(0, prev - 1))}
                    aria-label="Decrease home score"
                  >
                    −
                  </button>
                </div>
              </div>
            </div>
          </section>


        </aside>
      </main>
      <section className="docs" aria-labelledby="docs-title">
        <h2 id="docs-title">Baseball5 Guide</h2>
        <div className="docs-grid">
          <article>
            <h3>Introduction</h3>
            <p>
              Baseball5 (B5) is the World Baseball Softball Confederation&rsquo;s five-on-five street
              adaptation of baseball and softball. Played without bats or gloves, the discipline
              emphasises speed, inclusivity, and accessibility&mdash;any flat space becomes a playable
              diamond. Mixed-gender squads of five cycle through offence and defence over short,
              intense games.
            </p>
          </article>
          <article>
            <h3>Field</h3>
            <p>
              The fair territory is a perfect 18&nbsp;m square. Inside it sits a 13&nbsp;m square
              infield with the three bases and home plate at opposite corners. A 3&nbsp;m square
              batter&rsquo;s box extends from the home-plate corner into foul territory, and a 4.5&nbsp;m
              no-hit line spans from the first-base foul line to the third-base foul line. Bases are
              marked on the ground&mdash;first base is doubled, with a fair and foul half for safety.
              A 60&nbsp;cm safety zone free of obstacles surrounds the playing area.
            </p>
          </article>
          <article>
            <h3>Game Principles</h3>
            <p>
              Each side fields five athletes at a time and must keep at least two players of each
              gender on the court. Offence starts when the batter slaps the ball by hand from within
              the box; once the ball travels into fair territory beyond the no-hit line, runners are
              live. Defenders may field barehanded and record outs by force or tag. Every game lasts
              three regulation innings, with extra innings using automatic baserunners if needed.
            </p>
          </article>
          <article>
            <h3>Game Preliminaries</h3>
            <p>
              Teams submit an official lineup card before first pitch listing five starters and up to
              three substitutes. A coin toss determines home or visiting status, and the batting order
              is locked for the entire game (subs enter in the slot they replace). Temporary
              substitutions are permitted for bleeding or medical checks; injured players cannot
              re-enter. Coaches may request time-outs for tactical adjustments but must respect the
              30-second limit noted in the rulebook.
            </p>
          </article>
          <article>
            <h3>Game Rules</h3>
            <p>
              Each half-inning ends after three outs. Runners may leave the base only after contact and
              advance at their own risk. Balls landing inside the no-hit zone are foul unless they cross
              the diagonal line untouched. A run-ahead rule ends the contest when a team leads by 15 runs
              after three innings or 10 after four. Ties go to extra innings with automatic runners
              (first base in the 1st extra, first and second in the 2nd, all bases loaded from the 3rd
              onward). Defensive infractions, obstruction, and malicious contact follow WBSC standards.
            </p>
          </article>
          <article>
            <h3>History</h3>
            <p>
              Conceived by the WBSC in 2017, Baseball5 quickly spread through urban demonstrations,
              school programmes, and continental open tournaments. The inaugural Baseball5 World Cup
              took place in 2022, and the sport will debut at the Dakar 2026 Youth Olympic Games. WBSC
              continues to expand the discipline globally with development kits, coaching clinics, and
              annual international events.
            </p>
          </article>
        </div>
      </section>
    </div>
  )
}

export default App
