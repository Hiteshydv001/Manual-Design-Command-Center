# Manual Design Toolkit (MVP)

Create handcrafted quote posters, moodboards, inspiration boards, and vision boards without relying on AI-written statements. This MVP delivers two focused builders enhanced with **Gemini Nano AI** for intelligent background generation while keeping the designer in control of the message and layout.

## Features

- **Manual Quote Poster Generator** - Select from curated backgrounds, generate AI-enhanced gradients from prompts with Gemini Nano, or star your favorites. Overlay your own quote with custom fonts, colors, alignment, and orientation controls.
- **Manual Moodboard & Vision Board Generator** - Choose from multiple square, landscape, and portrait partition templates. Mix text callouts and image tiles, tweak typography, spacing, background colors, and instantly preview the full board.
- **🤖 Gemini Nano AI Integration** - Transforms simple prompts into vivid, detailed color descriptions for sophisticated gradient backgrounds. Falls back gracefully to algorithmic generation when AI is unavailable.
- **Lightweight, no-backend experience** - Everything runs client-side in React + TypeScript. AI processing happens locally on-device via Chrome's built-in Gemini Nano.

## Getting Started

```bash
npm install
npm run dev
```

Visit the printed dev server URL (default: `http://localhost:5173/`) to launch the toolkit.

### Enabling Gemini Nano AI (Optional)

For AI-enhanced background generation:

1. Use **Chrome 127+** (Canary or Dev channel recommended)
2. Enable flag: `chrome://flags/#prompt-api-for-gemini-nano`
3. Restart Chrome
4. Download model: `chrome://components/` → Find "Optimization Guide On Device Model" → Click "Check for update"
5. Wait for ~1.7GB download to complete
6. Reload the app - you'll see "✨ Gemini Nano AI Active"

**Note**: The app works perfectly without Gemini Nano using fallback gradient generation.

## Usage Notes

- **Quote poster builder**: Enter your text, adjust styling sliders, and switch backgrounds via the collection/favorites/generated tabs. Use the prompt field with Gemini Nano to generate sophisticated gradients (e.g., "calm lavender sunrise" → AI enhances to detailed color palette).
- **Moodboard builder**: Pick a layout from the dropdown, then click any partition to edit it. You can toggle between text and image modes, pick font styles, and control alignment per section.
- **AI Status Indicators**: 
  - ✨ "Gemini Nano AI Active" when ready
  - ⚠ "Gemini Nano downloading..." during model download
  - "Generate" button (no AI badge) when using fallback mode
- When you are ready to share, use your browser's screenshot tool or an image capture utility to export the canvas.

## Tech Stack

- React 18 with TypeScript (Vite)
- Modern CSS layout (flexbox + grid)
- **Gemini Nano** via Chrome Prompt API (Built-in AI)
- Google Fonts API for typography
- No server-side dependencies - 100% client-side

## Project Structure

```
src/
├── components/
│   ├── QuotePosterBuilder.tsx    # Quote poster with AI generation
│   └── MoodboardBuilder.tsx      # Moodboard/vision board builder
├── utils/
│   └── geminiNano.ts             # AI integration utilities
├── App.tsx                        # Main shell with tool switcher
├── App.css                        # Component styles
└── index.css                      # Global styles
```

## AI Features

### Background Generation
- **With Gemini Nano**: User prompt → AI enhancement → Rich gradient
  - Example: "sunset" → "Warm gradient transitioning from deep coral #FF6B6B through golden amber #FFD93D to soft lavender #C9A0FF, evoking a peaceful twilight atmosphere"
- **Without AI**: User prompt → Algorithmic hash-based gradient
  - Still produces unique, deterministic gradients from any text input

### API Reference
```typescript
// Check if Gemini Nano is available
const { available, status } = await checkGeminiNanoAvailability()
// status: 'readily' | 'after-download' | 'not-supported'

// Enhance prompt with AI
const enhanced = await generateBackgroundPromptWithGemini("ocean vibes")
```

## Browser Compatibility

| Feature | Chrome 127+ | Firefox | Safari | Edge |
|---------|-------------|---------|--------|------|
| Core Tools | ✅ | ✅ | ✅ | ✅ |
| Gemini Nano | ✅ | ❌ | ❌ | Future* |
| Fallback Mode | ✅ | ✅ | ✅ | ✅ |

*Edge (Chromium) may support in future releases

## Export & Sharing

- **Quote Posters**: Right-click preview → "Save image as..."
- **Moodboards**: Use OS screenshot tool (Win+Shift+S / Cmd+Shift+4)

## Future Enhancements (Beyond MVP)

- Canvas-based PNG/JPEG export
- LocalStorage persistence
- Custom font uploads
- Video in moodboard sections
- Collaborative sharing links
- Template gallery

This MVP is ready to extend with persistence, asset uploads, or export tooling as internship requirements evolve.

---

**Built with React + TypeScript + Vite + Gemini Nano AI**
