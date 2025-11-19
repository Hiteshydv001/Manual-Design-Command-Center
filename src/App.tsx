import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import QuotePosterBuilder from './components/QuotePosterBuilder'
import MoodboardBuilder from './components/MoodboardBuilder'
import type { QuotePosterBuilderHandle } from './components/QuotePosterBuilder'
import type { MoodboardBuilderHandle } from './components/MoodboardBuilder'
import './App.css'

type ToolId = 'quote-poster' | 'moodboard'

const TOOL_CONFIG = {
  'quote-poster': {
    id: 'quote-poster' as const,
    label: 'Manual Quote Posters',
    description: 'Write your own statements and stage them on cinematic gradients or curated photos.',
  },
  moodboard: {
    id: 'moodboard' as const,
    label: 'Manual Moodboards & Vision Boards',
    description: 'Shape inspiration grids, text prompts, and image tiles across modular layouts.',
  },
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Command Center', icon: '📊' },
  { id: 'quote-poster', label: 'Quote Posters', icon: '🖌', tool: 'quote-poster' as const },
  { id: 'moodboard', label: 'Moodboards', icon: '🧩', tool: 'moodboard' as const },
]

const ACTIVITY_METRICS = [
  { id: 'active', label: 'Active Canvas', value: 'Live Board', sublabel: 'Keep iterating today' },
  { id: 'velocity', label: 'Weekly Iterations', value: '36', sublabel: '+8 vs last cycle' },
  { id: 'palette', label: 'Palette Mood', value: 'Neo Evergreen', sublabel: 'Deep forest glow' },
]

const TOOL_TIPS: Record<ToolId, Array<{ title: string; body: string }>> = {
  'quote-poster': [
    { title: 'Typography Focus', body: 'Pair serif headlines with neon accents for high contrast legibility.' },
    { title: 'Prompt Hint', body: 'Describe mood, color temperature, and any visual texture you want in the background.' },
    { title: 'Export Trick', body: 'Right-click the canvas to save your draft, then share with the team.' },
  ],
  moodboard: [
    { title: 'Narrative Flow', body: 'Use mixed hero cells to create leading stories and supporting visuals.' },
    { title: 'Texture Mixing', body: 'Blend text cells with photography for fast alignment in creative reviews.' },
    { title: 'Spacing Control', body: 'Adjust gap and padding to match your presentation format before export.' },
  ],
}

function App() {
  const [activeTool, setActiveTool] = useState<ToolId>('quote-poster')
  const [toolbarMessage, setToolbarMessage] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const quoteBuilderRef = useRef<QuotePosterBuilderHandle | null>(null)
  const moodboardBuilderRef = useRef<MoodboardBuilderHandle | null>(null)
  const messageTimerRef = useRef<number | null>(null)

  const toolList = useMemo(() => Object.values(TOOL_CONFIG), [])
  const activeDescription = TOOL_CONFIG[activeTool]?.description
  const activeTips = TOOL_TIPS[activeTool]

  const triggerToolbarMessage = useCallback((message: string) => {
    setToolbarMessage(message)
    if (messageTimerRef.current) {
      window.clearTimeout(messageTimerRef.current)
    }
    messageTimerRef.current = window.setTimeout(() => {
      setToolbarMessage(null)
      messageTimerRef.current = null
    }, 2600)
  }, [])

  const handleNewProject = useCallback(() => {
    try {
      if (activeTool === 'quote-poster') {
        quoteBuilderRef.current?.resetPoster()
      } else {
        moodboardBuilderRef.current?.resetBoard()
      }
      triggerToolbarMessage('Started a fresh draft.')
    } catch (error) {
      console.error('Failed to reset project:', error)
      triggerToolbarMessage('Reset failed. Check console logs.')
    }
  }, [activeTool, triggerToolbarMessage])

  const handleExportDraft = useCallback(async () => {
    if (isExporting) {
      return
    }
    setIsExporting(true)
    try {
      if (activeTool === 'quote-poster') {
        if (!quoteBuilderRef.current) {
          throw new Error('Quote poster tool is not ready.')
        }
        await quoteBuilderRef.current.exportPoster()
      } else {
        if (!moodboardBuilderRef.current) {
          throw new Error('Moodboard tool is not ready.')
        }
        await moodboardBuilderRef.current.exportBoard()
      }
      triggerToolbarMessage('Draft downloaded as PNG.')
    } catch (error) {
      console.error('Export failed:', error)
      triggerToolbarMessage('Export failed. See console for details.')
    } finally {
      setIsExporting(false)
    }
  }, [activeTool, isExporting, triggerToolbarMessage])

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        window.clearTimeout(messageTimerRef.current)
      }
    }
  }, [])

  return (
    <div className="app-shell">
      <aside className="nav-panel">
        <div className="nav-brand">
          <img src="/logo.png" alt="Littlebee Studio Logo" className="brand-logo" />
          <div>
            <div className="brand-name">Littlebee Studio</div>
            <p className="brand-tag">Manual design ops</p>
          </div>
        </div>
        <nav className="nav-menu">
          {NAV_ITEMS.map((item) => {
            const isToolLink = item.tool !== undefined
            const isActive = isToolLink ? activeTool === item.tool : item.id === 'overview'

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                onClick={() => {
                  if (isToolLink) {
                    setActiveTool(item.tool)
                  }
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            )
          })}
        </nav>
        <div className="nav-foot">
          <div className="nav-foot-card">
            <p>Gemini Nano ready? Check the console for setup logs and status badges inside the builder.</p>
            <a
              className="nav-foot-link"
              href="https://chrome.dev/gemininano"
              target="_blank"
              rel="noreferrer"
            >
              Setup guide ↗
            </a>
          </div>
        </div>
      </aside>

      <div className="main-panel">
        <header className="workspace-header">
          <div>
            <h1>Manual Design Command Center</h1>
            <p>Craft posters and vision boards with a punchy retro design studio aesthetic.</p>
          </div>
          <div className="header-aside">
            <div className="header-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={handleNewProject}
                disabled={isExporting}
              >
                {isExporting ? 'Working...' : 'New Project'}
              </button>
              <button
                type="button"
                className="accent-button"
                onClick={handleExportDraft}
                disabled={isExporting}
              >
                {isExporting ? 'Exporting...' : 'Export Draft'}
              </button>
            </div>
            {toolbarMessage ? <span className="header-feedback">{toolbarMessage}</span> : null}
          </div>
        </header>

        <div className="metric-row">
          {ACTIVITY_METRICS.map((card) => (
            <div key={card.id} className="metric-card">
              <span className="metric-label">{card.label}</span>
              <strong className="metric-value">{card.value}</strong>
              <span className="metric-sublabel">{card.sublabel}</span>
            </div>
          ))}
        </div>

        <section className="tool-area">
          <div className="tool-tabs">
            {toolList.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className={`tool-tab ${activeTool === tool.id ? 'tool-tab-active' : ''}`}
                onClick={() => setActiveTool(tool.id)}
              >
                <span className="tool-tab-label">{tool.label}</span>
              </button>
            ))}
          </div>

          <div className="tool-description">
            <h2>{TOOL_CONFIG[activeTool].label}</h2>
            <p>{activeDescription}</p>
          </div>

          <div className="tool-surface">
            {activeTool === 'quote-poster' ? <QuotePosterBuilder ref={quoteBuilderRef} /> : null}
            {activeTool === 'moodboard' ? <MoodboardBuilder ref={moodboardBuilderRef} /> : null}
          </div>
        </section>
      </div>

      <aside className="insights-panel">
        <div className="profile-card">
          <img src="/employee.png" alt="Merry, Lead Designer" className="profile-avatar-img" />
          <div>
            <div className="profile-name">Merry, Lead Designer</div>
            <span className="profile-role">Reviewing {TOOL_CONFIG[activeTool].label}</span>
          </div>
        </div>

        <section className="tips-stack">
          <h3>Workflow highlights</h3>
          <ul>
            {activeTips.map((tip) => (
              <li key={tip.title}>
                <strong>{tip.title}</strong>
                <p>{tip.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="status-card">
          <h3>Live Systems</h3>
          <div className="status-item">
            <span className="status-dot status-ok" />
            <div>
              <p>Gemini Nano prompt API</p>
              <span>Check console for detailed logs</span>
            </div>
          </div>
          <div className="status-item">
            <span className="status-dot status-idle" />
            <div>
              <p>Gradient synthesizer</p>
              <span>Ready for manual overrides</span>
            </div>
          </div>
          <div className="status-item">
            <span className="status-dot status-warn" />
            <div>
              <p>Asset sync</p>
              <span>Connect drive to enable cloud saves</span>
            </div>
          </div>
        </section>
      </aside>
    </div>
  )
}

export default App
