import type { ChangeEvent } from 'react'
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'

type LayoutDefinition = {
  id: string
  name: string
  description: string
  aspectRatio: string
  columns: string
  rows: string
  template: string[]
}

type ContentType = 'empty' | 'text' | 'image'

type HorizontalAlign = 'left' | 'center' | 'right'

type VerticalAlign = 'flex-start' | 'center' | 'flex-end'

type ObjectFitOption = 'cover' | 'contain'

interface CellData {
  id: string
  area: string
  label: string
  contentType: ContentType
  text: string
  textAlign: HorizontalAlign
  verticalAlign: VerticalAlign
  fontFamily: string
  fontSize: number
  textColor: string
  backgroundColor: string
  imageUrl: string
  objectFit: ObjectFitOption
}

const BOARD_FONTS = [
  { label: 'Inter', value: '"Inter", sans-serif' },
  { label: 'Playfair Display', value: '"Playfair Display", serif' },
  { label: 'Poppins', value: '"Poppins", sans-serif' },
  { label: 'Cormorant Garamond', value: '"Cormorant Garamond", serif' },
]

const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'image', label: 'Image' },
  { value: 'empty', label: 'Empty' },
]

const H_ALIGN_OPTIONS: { value: HorizontalAlign; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

const V_ALIGN_OPTIONS: { value: VerticalAlign; label: string }[] = [
  { value: 'flex-start', label: 'Top' },
  { value: 'center', label: 'Middle' },
  { value: 'flex-end', label: 'Bottom' },
]

const OBJECT_FIT_OPTIONS: { value: ObjectFitOption; label: string }[] = [
  { value: 'cover', label: 'Cover' },
  { value: 'contain', label: 'Contain' },
]

export interface MoodboardBuilderHandle {
  resetBoard: () => void
  exportBoard: () => Promise<void>
}

function createTemplate(rows: number, columns: number, prefix: string) {
  const template: string[] = []
  let count = 0
  for (let row = 0; row < rows; row += 1) {
    const areas: string[] = []
    for (let column = 0; column < columns; column += 1) {
      count += 1
      areas.push(`${prefix}${count}`)
    }
    template.push(areas.join(' '))
  }
  return template
}

const LAYOUTS: LayoutDefinition[] = [
  {
    id: 'square-4',
    name: 'Square - 4 sections',
    description: 'Classic 2 x 2 grid for balanced moodboards.',
    aspectRatio: '1 / 1',
    columns: 'repeat(2, 1fr)',
    rows: 'repeat(2, 1fr)',
    template: ['a1 a2', 'a3 a4'],
  },
  {
    id: 'square-8',
    name: 'Square - 8 sections',
    description: 'Eight equal squares to mix imagery and captions.',
    aspectRatio: '1 / 1',
    columns: 'repeat(4, 1fr)',
    rows: 'repeat(2, 1fr)',
    template: ['b1 b2 b3 b4', 'b5 b6 b7 b8'],
  },
  {
    id: 'square-mixed',
    name: 'Square - Mixed focus',
    description: 'Two hero areas paired with two smaller callouts.',
    aspectRatio: '1 / 1',
    columns: '1.5fr 1fr',
    rows: '2fr 1fr 1fr',
    template: ['c1 c2', 'c3 c2', 'c3 c4'],
  },
  {
    id: 'rect-uniform',
    name: 'Rectangle - Uniform 8',
    description: 'Landscape board split into eight equal tiles.',
    aspectRatio: '4 / 3',
    columns: 'repeat(4, 1fr)',
    rows: 'repeat(2, 1fr)',
    template: ['d1 d2 d3 d4', 'd5 d6 d7 d8'],
  },
  {
    id: 'rect-mixed',
    name: 'Rectangle - Mixed 4',
    description: 'Two hero rectangles complemented by two small callouts.',
    aspectRatio: '4 / 3',
    columns: '2fr 1fr 1fr',
    rows: 'repeat(2, 1fr)',
    template: ['e1 e2 e3', 'e1 e4 e4'],
  },
  {
    id: 'rect-left-highlight',
    name: 'Rectangle - Left highlight',
    description: 'Large story panel on the left with three supporting tiles on the right.',
    aspectRatio: '4 / 3',
    columns: '2fr 1fr',
    rows: 'repeat(3, 1fr)',
    template: ['f1 f2', 'f1 f3', 'f1 f4'],
  },
  {
    id: 'rect-right-highlight',
    name: 'Rectangle - Right highlight',
    description: 'Hero story on the right, three stacked callouts on the left.',
    aspectRatio: '4 / 3',
    columns: '1fr 2fr',
    rows: 'repeat(3, 1fr)',
    template: ['g1 g2', 'g3 g2', 'g4 g2'],
  },
  {
    id: 'rect-16',
    name: 'Rectangle - Grid 16',
    description: 'Sixteen equal rectangles for expansive idea dumps.',
    aspectRatio: '4 / 3',
    columns: 'repeat(4, 1fr)',
    rows: 'repeat(4, 1fr)',
    template: createTemplate(4, 4, 'h'),
  },
  {
    id: 'portrait-8',
    name: 'Portrait - 8 sections',
    description: 'Vertical board with eight equal panels.',
    aspectRatio: '2 / 3',
    columns: 'repeat(2, 1fr)',
    rows: 'repeat(4, 1fr)',
    template: ['i1 i2', 'i3 i4', 'i5 i6', 'i7 i8'],
  },
  {
    id: 'portrait-16',
    name: 'Portrait - Grid 16',
    description: 'Sixteen portrait tiles for deep storytelling.',
    aspectRatio: '2 / 3',
    columns: 'repeat(2, 1fr)',
    rows: 'repeat(8, 1fr)',
    template: createTemplate(8, 2, 'j'),
  },
]

function buildCells(layout: LayoutDefinition): Record<string, CellData> {
  const uniqueAreas: string[] = []
  const seen = new Set<string>()

  for (const row of layout.template) {
    const areas = row.split(' ').filter((token) => token.trim().length > 0)
    for (const area of areas) {
      if (!seen.has(area)) {
        seen.add(area)
        uniqueAreas.push(area)
      }
    }
  }

  return uniqueAreas.reduce<Record<string, CellData>>((acc, area, index) => {
    acc[area] = {
      id: area,
      area,
      label: `Section ${index + 1}`,
      contentType: 'empty',
      text: '',
      textAlign: 'center',
      verticalAlign: 'center',
      fontFamily: BOARD_FONTS[0].value,
      fontSize: 18,
      textColor: '#1f2933',
      backgroundColor: '#f3f4f6',
      imageUrl: '',
      objectFit: 'cover',
    }
    return acc
  }, {})
}

const DEFAULT_LAYOUT = LAYOUTS[0]

const MoodboardBuilder = forwardRef<MoodboardBuilderHandle>((_, ref) => {
  const [layoutId, setLayoutId] = useState<string>(DEFAULT_LAYOUT.id)
  const [boardPadding, setBoardPadding] = useState(16)
  const [boardGap, setBoardGap] = useState(12)
  const [boardBackground, setBoardBackground] = useState('#ffffff')
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null)
  const [cells, setCells] = useState<Record<string, CellData>>(() => buildCells(DEFAULT_LAYOUT))
  const moodboardStageRef = useRef<HTMLDivElement | null>(null)

  const activeLayout = useMemo(
    () => LAYOUTS.find((layout) => layout.id === layoutId) ?? DEFAULT_LAYOUT,
    [layoutId],
  )

  const selectedCell = selectedCellId ? cells[selectedCellId] : null

  const updateCell = (id: string, payload: Partial<CellData>) => {
    setCells((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        ...payload,
      },
    }))
  }

  const handleContentTypeChange = (event: ChangeEvent<HTMLSelectElement>, id: string) => {
    const value = event.target.value as ContentType
    updateCell(id, { contentType: value })
  }

  const renderCellContent = (cell: CellData) => {
    if (cell.contentType === 'image') {
      if (!cell.imageUrl.trim()) {
        return <span className="cell-placeholder">Add image URL</span>
      }
      return (
        <img
          src={cell.imageUrl}
          alt={cell.label}
          style={{ objectFit: cell.objectFit }}
          className="cell-image"
        />
      )
    }

    if (cell.contentType === 'text') {
      return (
        <div className="cell-text" style={{ fontFamily: cell.fontFamily, fontSize: cell.fontSize }}>
          <span style={{ color: cell.textColor, whiteSpace: 'pre-wrap' }}>
            {cell.text || 'Add text'}
          </span>
        </div>
      )
    }

    return <span className="cell-placeholder">Empty</span>
  }

  useImperativeHandle(ref, () => ({
    resetBoard: () => {
      setLayoutId(DEFAULT_LAYOUT.id)
      setBoardPadding(16)
      setBoardGap(12)
      setBoardBackground('#ffffff')
      setCells(buildCells(DEFAULT_LAYOUT))
      setSelectedCellId(null)
    },
    exportBoard: async () => {
      if (!moodboardStageRef.current) {
        throw new Error('Moodboard preview is not available for export.')
      }

      const dataUrl = await toPng(moodboardStageRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      })

      const downloadLink = document.createElement('a')
      downloadLink.href = dataUrl
      downloadLink.download = `moodboard-${Date.now()}.png`
      downloadLink.click()
    },
  }))

  return (
    <div className="builder-shell moodboard-shell">
      <div className="builder-sidebar">
        <h2>Manual Moodboard, Inspiration &amp; Vision Board</h2>
        <p className="builder-subcopy">
          Choose a layout, then curate visuals and copy inside each partition to capture the vibe of
          your project.
        </p>

        <section className="panel-section">
          <h3>Board Layout</h3>
          <label className="panel-label" htmlFor="layout-select">
            Partition blueprint
          </label>
          <select
            id="layout-select"
            className="panel-input"
            value={layoutId}
            onChange={(event) => {
              const nextId = event.target.value
              const nextLayout = LAYOUTS.find((layout) => layout.id === nextId) ?? DEFAULT_LAYOUT
              setLayoutId(nextLayout.id)
              setCells(buildCells(nextLayout))
              setSelectedCellId(null)
            }}
          >
            {LAYOUTS.map((layout) => (
              <option key={layout.id} value={layout.id}>
                {layout.name}
              </option>
            ))}
          </select>
          <p className="panel-hint">{activeLayout.description}</p>

          <label className="panel-label" htmlFor="board-padding">
            Canvas padding
          </label>
          <div className="panel-slider">
            <input
              id="board-padding"
              type="range"
              min={0}
              max={48}
              value={boardPadding}
              onChange={(event) => setBoardPadding(Number(event.target.value))}
            />
            <span>{boardPadding}px</span>
          </div>

          <label className="panel-label" htmlFor="board-gap">
            Gap between sections
          </label>
          <div className="panel-slider">
            <input
              id="board-gap"
              type="range"
              min={0}
              max={32}
              value={boardGap}
              onChange={(event) => setBoardGap(Number(event.target.value))}
            />
            <span>{boardGap}px</span>
          </div>

          <label className="panel-label" htmlFor="board-background">
            Board background
          </label>
          <input
            id="board-background"
            type="color"
            className="panel-color"
            value={boardBackground}
            onChange={(event) => setBoardBackground(event.target.value)}
          />
        </section>

        {selectedCell ? (
          <section className="panel-section">
            <div className="panel-header">
              <h3>{selectedCell.label}</h3>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  updateCell(selectedCell.id, {
                    contentType: 'empty',
                    text: '',
                    imageUrl: '',
                  })
                }
              >
                Reset
              </button>
            </div>
            <label className="panel-label" htmlFor="content-type">
              Content type
            </label>
            <select
              id="content-type"
              className="panel-input"
              value={selectedCell.contentType}
              onChange={(event) => handleContentTypeChange(event, selectedCell.id)}
            >
              {CONTENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label className="panel-label" htmlFor="section-background">
              Section background
            </label>
            <input
              id="section-background"
              type="color"
              className="panel-color"
              value={selectedCell.backgroundColor}
              onChange={(event) =>
                updateCell(selectedCell.id, {
                  backgroundColor: event.target.value,
                })
              }
            />

            {selectedCell.contentType === 'text' ? (
              <>
                <label className="panel-label" htmlFor="section-text">
                  Copy
                </label>
                <textarea
                  id="section-text"
                  className="panel-textarea"
                  rows={4}
                  value={selectedCell.text}
                  onChange={(event) =>
                    updateCell(selectedCell.id, { text: event.target.value })
                  }
                />

                <label className="panel-label" htmlFor="section-font">
                  Font family
                </label>
                <select
                  id="section-font"
                  className="panel-input"
                  value={selectedCell.fontFamily}
                  onChange={(event) =>
                    updateCell(selectedCell.id, { fontFamily: event.target.value })
                  }
                >
                  {BOARD_FONTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <label className="panel-label" htmlFor="section-font-size">
                  Font size
                </label>
                <div className="panel-slider">
                  <input
                    id="section-font-size"
                    type="range"
                    min={12}
                    max={48}
                    value={selectedCell.fontSize}
                    onChange={(event) =>
                      updateCell(selectedCell.id, {
                        fontSize: Number(event.target.value),
                      })
                    }
                  />
                  <span>{selectedCell.fontSize}px</span>
                </div>

                <label className="panel-label" htmlFor="section-text-color">
                  Text color
                </label>
                <input
                  id="section-text-color"
                  type="color"
                  className="panel-color"
                  value={selectedCell.textColor}
                  onChange={(event) =>
                    updateCell(selectedCell.id, {
                      textColor: event.target.value,
                    })
                  }
                />

                <label className="panel-label">Horizontal alignment</label>
                <div className="pill-group">
                  {H_ALIGN_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`pill ${
                        selectedCell.textAlign === option.value ? 'pill-active' : ''
                      }`}
                      onClick={() =>
                        updateCell(selectedCell.id, { textAlign: option.value })
                      }
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <label className="panel-label">Vertical alignment</label>
                <div className="pill-group">
                  {V_ALIGN_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`pill ${
                        selectedCell.verticalAlign === option.value ? 'pill-active' : ''
                      }`}
                      onClick={() =>
                        updateCell(selectedCell.id, { verticalAlign: option.value })
                      }
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            {selectedCell.contentType === 'image' ? (
              <>
                <label className="panel-label" htmlFor="section-image">
                  Image URL
                </label>
                <input
                  id="section-image"
                  className="panel-input"
                  placeholder="https://..."
                  value={selectedCell.imageUrl}
                  onChange={(event) =>
                    updateCell(selectedCell.id, { imageUrl: event.target.value })
                  }
                />

                <label className="panel-label">Image behaviour</label>
                <div className="pill-group">
                  {OBJECT_FIT_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`pill ${
                        selectedCell.objectFit === option.value ? 'pill-active' : ''
                      }`}
                      onClick={() =>
                        updateCell(selectedCell.id, { objectFit: option.value })
                      }
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </section>
        ) : (
          <section className="panel-section">
            <h3>How to use</h3>
            <ul className="panel-list">
              <li>Select a layout to match your storytelling format.</li>
              <li>Click any partition in the preview to edit its contents.</li>
              <li>Add text for mantras or prompts, or drop in remote image URLs.</li>
              <li>Fine-tune spacing, background colors, and typography as you curate.</li>
            </ul>
          </section>
        )}
      </div>

      <div className="builder-preview">
        <div
          className="moodboard-stage"
          style={{ backgroundColor: boardBackground }}
          ref={moodboardStageRef}
        >
          <div
            className="moodboard-frame"
            style={{
              aspectRatio: activeLayout.aspectRatio,
              padding: boardPadding,
            }}
          >
            <div
              className="moodboard-grid"
              style={{
                gridTemplateColumns: activeLayout.columns,
                gridTemplateRows: activeLayout.rows,
                gridTemplateAreas: activeLayout.template
                  .map((row) => `"${row}"`)
                  .join(' '),
                gap: boardGap,
              }}
            >
              {Object.values(cells).map((cell) => {
                const horizontalFlex =
                  cell.textAlign === 'left'
                    ? 'flex-start'
                    : cell.textAlign === 'right'
                    ? 'flex-end'
                    : 'center'

                return (
                  <button
                    key={cell.id}
                    type="button"
                    className={`moodboard-cell ${
                      selectedCellId === cell.id ? 'cell-selected' : ''
                    }`}
                    style={{
                      gridArea: cell.area,
                      backgroundColor: cell.backgroundColor,
                      justifyContent: cell.verticalAlign,
                      alignItems: horizontalFlex,
                    }}
                    onClick={() => setSelectedCellId(cell.id)}
                  >
                    {renderCellContent(cell)}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <p className="preview-hint">
          Tip: Use Export Draft to download this board as a PNG.
        </p>
      </div>
    </div>
  )
})

MoodboardBuilder.displayName = 'MoodboardBuilder'

export default MoodboardBuilder
