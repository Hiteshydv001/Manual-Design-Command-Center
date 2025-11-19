import type { FormEvent } from 'react'
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { toPng } from 'html-to-image'
import {
  checkGeminiNanoAvailability,
  generateBackgroundPromptWithGemini,
} from '../utils/geminiNano'

type BackgroundSource = 'collection' | 'generated'

type BackgroundOption = {
  id: string
  label: string
  type: 'image' | 'gradient'
  source: BackgroundSource
  value: string
  thumbnail: string
}

type PosterOrientation = 'portrait' | 'landscape'
type TextOrientation = 'horizontal' | 'vertical'
type TextAlignOption = 'left' | 'center' | 'right'
type VerticalAlignOption = 'flex-start' | 'center' | 'flex-end'

const COLLECTION_BACKGROUNDS: BackgroundOption[] = [
  {
    id: 'bg-sunrise-dunes',
    label: 'Sunrise Dunes',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=400&q=60',
  },
  {
    id: 'bg-mountains-mist',
    label: 'Misty Peaks',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=400&q=60',
  },
  {
    id: 'bg-neon-city',
    label: 'Neon City',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1508057198894-247b23fe5ade?auto=format&fit=crop&w=400&q=60',
  },
  {
    id: 'bg-minimal-arches',
    label: 'Minimal Arches',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1550948390-6eb7fa773072?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1550948390-6eb7fa773072?auto=format&fit=crop&w=400&q=60',
  },
  {
    id: 'bg-ocean-glow',
    label: 'Ocean Glow',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=60',
  },
  {
    id: 'bg-golden-forest',
    label: 'Golden Forest',
    type: 'image',
    source: 'collection',
    value:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80',
    thumbnail:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=400&q=60',
  },
]

const FONT_OPTIONS = [
  { label: 'Playfair Display', value: '"Playfair Display", serif' },
  { label: 'Poppins', value: '"Poppins", sans-serif' },
  { label: 'Cormorant Garamond', value: '"Cormorant Garamond", serif' },
  { label: 'Space Grotesk', value: '"Space Grotesk", sans-serif' },
  { label: 'Merriweather', value: '"Merriweather", serif' },
]

const TEXT_ALIGN_OPTIONS: { value: TextAlignOption; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

const VERTICAL_ALIGN_OPTIONS: { value: VerticalAlignOption; label: string }[] =
  [
    { value: 'flex-start', label: 'Top' },
    { value: 'center', label: 'Middle' },
    { value: 'flex-end', label: 'Bottom' },
  ]

const POSTER_ORIENTATION_OPTIONS: {
  value: PosterOrientation
  label: string
}[] = [
  { value: 'portrait', label: 'Portrait (3:4)' },
  { value: 'landscape', label: 'Landscape (16:9)' },
]

const TEXT_ORIENTATION_OPTIONS: { value: TextOrientation; label: string }[] = [
  { value: 'horizontal', label: 'Horizontal' },
  { value: 'vertical', label: 'Vertical' },
]

const initialQuote = 'Design the future you want to see.'

export interface QuotePosterBuilderHandle {
  resetPoster: () => void
  exportPoster: () => Promise<void>
}

function generateGradientFromPrompt(prompt: string): string {
  const normalized = prompt.trim() || 'dreamscape'
  let hash = 0
  for (let i = 0; i < normalized.length; i += 1) {
    hash = normalized.charCodeAt(i) + ((hash << 5) - hash)
    hash &= hash
  }

  const colorFromHash = (modifier: number) => {
    const raw = Math.sin(hash + modifier) * 43758.5453123
    const hex = Math.floor((raw - Math.floor(raw)) * 0xffffff)
      .toString(16)
      .padStart(6, '0')
    return `#${hex}`
  }

  const c1 = colorFromHash(1)
  const c2 = colorFromHash(5)
  const c3 = colorFromHash(11)
  return `linear-gradient(135deg, ${c1}, ${c2}, ${c3})`
}

const QuotePosterBuilder = forwardRef<QuotePosterBuilderHandle>((_, ref) => {
  const [quoteText, setQuoteText] = useState(initialQuote)
  const [quoteAuthor, setQuoteAuthor] = useState('')
  const [fontFamily, setFontFamily] = useState(FONT_OPTIONS[0].value)
  const [fontSize, setFontSize] = useState(48)
  const [lineHeight, setLineHeight] = useState(1.3)
  const [letterSpacing, setLetterSpacing] = useState(0)
  const [fontColor, setFontColor] = useState('#ffffff')
  const [textAlign, setTextAlign] = useState<TextAlignOption>('center')
  const [verticalAlign, setVerticalAlign] =
    useState<VerticalAlignOption>('center')
  const [textOrientation, setTextOrientation] =
    useState<TextOrientation>('horizontal')
  const [posterOrientation, setPosterOrientation] =
    useState<PosterOrientation>('portrait')
  const [textPadding, setTextPadding] = useState(48)
  const [backgroundPrompt, setBackgroundPrompt] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState<
    'collection' | 'favorites' | 'generated'
  >('collection')
  const [aiAvailable, setAiAvailable] = useState(false)
  const [aiStatus, setAiStatus] = useState<string>('checking')
  const [isGeneratingWithAI, setIsGeneratingWithAI] = useState(false)
  const [customBackgrounds, setCustomBackgrounds] = useState<
    BackgroundOption[]
  >([])
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [selectedBackgroundId, setSelectedBackgroundId] = useState<string>(
    COLLECTION_BACKGROUNDS[0]?.id ?? '',
  )
  const posterStageRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    checkGeminiNanoAvailability().then((result) => {
      setAiAvailable(result.available)
      setAiStatus(result.status)
    })
  }, [])

  const allBackgrounds = useMemo(
    () => [...COLLECTION_BACKGROUNDS, ...customBackgrounds],
    [customBackgrounds],
  )

  const selectedBackground = useMemo(
    () =>
      allBackgrounds.find((bg) => bg.id === selectedBackgroundId) ??
      COLLECTION_BACKGROUNDS[0],
    [allBackgrounds, selectedBackgroundId],
  )

  const visibleBackgrounds = useMemo(() => {
    if (selectedTab === 'favorites') {
      return allBackgrounds.filter((bg) => favoriteIds.includes(bg.id))
    }
    if (selectedTab === 'generated') {
      return allBackgrounds.filter((bg) => bg.source === 'generated')
    }
    return allBackgrounds.filter((bg) => bg.source === 'collection')
  }, [allBackgrounds, favoriteIds, selectedTab])

  const handleGenerateBackground = async (event: FormEvent) => {
    event.preventDefault()
    const prompt = backgroundPrompt.trim()
    if (!prompt) {
      setFeedbackMessage(
        'Describe the mood or colors you want for the background first.',
      )
      return
    }

    setIsGeneratingWithAI(true)
    setFeedbackMessage('Generating...')

    try {
      let enhancedPrompt = prompt

      if (aiAvailable) {
        try {
          enhancedPrompt = await generateBackgroundPromptWithGemini(prompt)
          setFeedbackMessage(
            `AI enhanced: "${enhancedPrompt.substring(0, 60)}..."`,
          )
        } catch (aiError) {
          console.error('AI enhancement failed:', aiError)
          setFeedbackMessage('AI unavailable, using fallback generation...')
        }
      }

      const gradient = generateGradientFromPrompt(enhancedPrompt)
      const id = `generated-${Date.now()}`
      const newBackground: BackgroundOption = {
        id,
        label: aiAvailable ? `AI - ${prompt}` : `Prompt - ${prompt}`,
        type: 'gradient',
        source: 'generated',
        value: gradient,
        thumbnail: gradient,
      }

      setCustomBackgrounds((prev) => [newBackground, ...prev])
      setSelectedBackgroundId(id)
      setSelectedTab('generated')
      setBackgroundPrompt('')

      setTimeout(() => {
        setFeedbackMessage(
          aiAvailable
            ? 'Generated with Gemini Nano AI! Feel free to tweak the text style.'
            : 'Generated a unique gradient from your prompt. Feel free to tweak the text style!',
        )
      }, 2000)
    } catch (error) {
      console.error('Background generation error:', error)
      setFeedbackMessage('Generation failed. Please try again.')
    } finally {
      setIsGeneratingWithAI(false)
    }
  }

  useImperativeHandle(ref, () => ({
    resetPoster: () => {
      setQuoteText(initialQuote)
      setQuoteAuthor('')
      setFontFamily(FONT_OPTIONS[0].value)
      setFontSize(48)
      setLineHeight(1.3)
      setLetterSpacing(0)
      setFontColor('#ffffff')
      setTextAlign('center')
      setVerticalAlign('center')
      setTextOrientation('horizontal')
      setPosterOrientation('portrait')
      setTextPadding(48)
      setBackgroundPrompt('')
      setFeedbackMessage(null)
      setSelectedTab('collection')
      setCustomBackgrounds([])
      setFavoriteIds([])
      setSelectedBackgroundId(COLLECTION_BACKGROUNDS[0]?.id ?? '')
    },
    exportPoster: async () => {
      if (!posterStageRef.current) {
        throw new Error('Poster preview is not available for export.')
      }

      const dataUrl = await toPng(posterStageRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        filter: (node: HTMLElement) =>
          !node.classList.contains('preview-hint'),
      })

      const downloadLink = document.createElement('a')
      downloadLink.href = dataUrl
      downloadLink.download = `quote-poster-${Date.now()}.png`
      downloadLink.click()
    },
  }))

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const backgroundStyle = selectedBackground
    ? selectedBackground.type === 'image'
      ? {
          backgroundImage: `url(${selectedBackground.value})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : { backgroundImage: selectedBackground.value }
    : {}

  return (
    <div className="builder-shell">
      <div className="builder-sidebar">
        <h2>Manual Quote Poster Generator</h2>
        <p className="builder-subcopy">
          Craft a typography-forward design by pairing curated or generated
          backgrounds with your own words.
        </p>

        <section className="panel-section">
          <h3>Text Content</h3>
          <label className="panel-label" htmlFor="quote-text">
            Quote or statement
          </label>
          <textarea
            id="quote-text"
            value={quoteText}
            rows={4}
            className="panel-textarea"
            onChange={(event) => setQuoteText(event.target.value)}
          />

          <label className="panel-label" htmlFor="quote-author">
            Attribution (optional)
          </label>
          <input
            id="quote-author"
            value={quoteAuthor}
            className="panel-input"
            onChange={(event) => setQuoteAuthor(event.target.value)}
            placeholder="- Author or source"
          />
        </section>

        <section className="panel-section">
          <h3>Typography</h3>
          <label className="panel-label" htmlFor="font-family">
            Font family
          </label>
          <select
            id="font-family"
            value={fontFamily}
            className="panel-input"
            onChange={(event) => setFontFamily(event.target.value)}
          >
            {FONT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div className="panel-grid">
            <label className="panel-label" htmlFor="font-size">
              Font size
            </label>
            <div className="panel-slider">
              <input
                id="font-size"
                type="range"
                min={18}
                max={45}
                value={fontSize}
                onChange={(event) => setFontSize(Number(event.target.value))}
              />
              <span>{fontSize}px</span>
            </div>

            <label className="panel-label" htmlFor="line-height">
              Line height
            </label>
            <div className="panel-slider">
              <input
                id="line-height"
                type="range"
                min={1}
                max={2}
                step={0.05}
                value={lineHeight}
                onChange={(event) =>
                  setLineHeight(Number(event.target.value))
                }
              />
              <span>{lineHeight.toFixed(2)}</span>
            </div>

            <label className="panel-label" htmlFor="letter-spacing">
              Letter spacing
            </label>
            <div className="panel-slider">
              <input
                id="letter-spacing"
                type="range"
                min={-2}
                max={8}
                step={0.5}
                value={letterSpacing}
                onChange={(event) =>
                  setLetterSpacing(Number(event.target.value))
                }
              />
              <span>{letterSpacing.toFixed(1)}px</span>
            </div>
          </div>

          <label className="panel-label" htmlFor="font-color">
            Font color
          </label>
          <input
            id="font-color"
            type="color"
            value={fontColor}
            className="panel-color"
            onChange={(event) => setFontColor(event.target.value)}
          />
        </section>

        <section className="panel-section">
          <h3>Layout &amp; Alignment</h3>
          <div className="pill-group">
            {POSTER_ORIENTATION_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`pill ${
                  posterOrientation === option.value ? 'pill-active' : ''
                }`}
                onClick={() => setPosterOrientation(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="pill-group">
            {TEXT_ORIENTATION_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`pill ${
                  textOrientation === option.value ? 'pill-active' : ''
                }`}
                onClick={() => setTextOrientation(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <label className="panel-label">Horizontal alignment</label>
          <div className="pill-group">
            {TEXT_ALIGN_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`pill ${
                  textAlign === option.value ? 'pill-active' : ''
                }`}
                onClick={() => setTextAlign(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <label className="panel-label">Vertical alignment</label>
          <div className="pill-group">
            {VERTICAL_ALIGN_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`pill ${
                  verticalAlign === option.value ? 'pill-active' : ''
                }`}
                onClick={() => setVerticalAlign(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <label className="panel-label" htmlFor="text-padding">
            Text padding
          </label>
          <div className="panel-slider">
            <input
              id="text-padding"
              type="range"
              min={16}
              max={84}
              value={textPadding}
              onChange={(event) =>
                setTextPadding(Number(event.target.value))
              }
            />
            <span>{textPadding}px</span>
          </div>
        </section>

        <section className="panel-section">
          <h3>Background</h3>
          <p className="panel-hint">
            Browse curated posters, revisit your favorites, or generate a new
            gradient from a simple prompt.
          </p>
          <div className="tab-bar">
            <button
              type="button"
              className={`tab ${
                selectedTab === 'collection' ? 'tab-active' : ''
              }`}
              onClick={() => setSelectedTab('collection')}
            >
              Collection
            </button>
            <button
              type="button"
              className={`tab ${
                selectedTab === 'favorites' ? 'tab-active' : ''
              }`}
              onClick={() => setSelectedTab('favorites')}
            >
              Favorites
            </button>
            <button
              type="button"
              className={`tab ${
                selectedTab === 'generated' ? 'tab-active' : ''
              }`}
              onClick={() => setSelectedTab('generated')}
            >
              Generated
            </button>
          </div>

          <div className="background-grid">
            {visibleBackgrounds.length === 0 ? (
              <div className="empty-state">
                Nothing here yet. Add some favorites or generate a gradient.
              </div>
            ) : (
              visibleBackgrounds.map((bg) => {
                const isActive = selectedBackgroundId === bg.id
                const isFavorite = favoriteIds.includes(bg.id)
                return (
                  <div
                    key={bg.id}
                    className={`background-card ${
                      isActive ? 'background-card-active' : ''
                    }`}
                    onClick={() => setSelectedBackgroundId(bg.id)}
                  >
                    <div
                      className="background-thumb"
                      style={
                        bg.type === 'image'
                          ? { backgroundImage: `url(${bg.thumbnail})` }
                          : { backgroundImage: bg.thumbnail }
                      }
                    />
                    <div className="background-meta">
                      <span>{bg.label}</span>
                      <button
                        type="button"
                        className={`favorite-toggle ${
                          isFavorite ? 'favorite-toggle-active' : ''
                        }`}
                        onClick={(event) => {
                          event.stopPropagation()
                          toggleFavorite(bg.id)
                        }}
                      >
                        ★
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          <form className="prompt-row" onSubmit={handleGenerateBackground}>
            <input
              value={backgroundPrompt}
              className="panel-input"
              onChange={(event) =>
                setBackgroundPrompt(event.target.value)
              }
              placeholder='Try "calm lavender sunrise" or "bold neon energy"'
              disabled={isGeneratingWithAI}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={isGeneratingWithAI}
            >
              {isGeneratingWithAI
                ? 'Generating...'
                : aiAvailable
                ? 'Generate with AI'
                : 'Generate'}
            </button>
          </form>

          {aiAvailable && aiStatus === 'readily' ? (
            <p className="ai-badge">✨ Gemini Nano AI Active</p>
          ) : aiStatus === 'after-download' ? (
            <p className="ai-badge-warn">⚠ Gemini Nano downloading...</p>
          ) : null}

          {feedbackMessage ? (
            <p className="panel-feedback">{feedbackMessage}</p>
          ) : null}
        </section>
      </div>

      <div className="builder-preview">
        <div
          className={`poster-stage ${
            posterOrientation === 'portrait' ? 'is-portrait' : 'is-landscape'
          }`}
          style={backgroundStyle}
          ref={posterStageRef}
        >
          <div
            className={`poster-text ${
              textOrientation === 'vertical' ? 'vertical' : 'horizontal'
            }`}
            style={{
              fontFamily,
              fontSize,
              lineHeight,
              color: fontColor,
              textAlign,
              justifyContent: verticalAlign, // top / middle / bottom
              padding: `${textPadding}px`,
            }}
          >
            <div className="poster-text-inner">
              <span
                className="quote-body"
                style={{ letterSpacing }} // letter spacing applied here
              >
                {quoteText}
              </span>
              {quoteAuthor ? (
                <span
                  className="quote-author"
                  style={{ letterSpacing }}
                >
                  - {quoteAuthor}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <p className="preview-hint">
          Tip: Use Export Draft above to download this poster as a PNG.
        </p>
      </div>
    </div>
  )
})

QuotePosterBuilder.displayName = 'QuotePosterBuilder'

export default QuotePosterBuilder
