/**
 * Gemini Nano integration via Chrome's built-in AI (Prompt API)
 * Requires Chrome 127+ with experimental AI features enabled
 */

interface AICapabilities {
  available: 'readily' | 'after-download' | 'no'
}

interface AISession {
  prompt: (text: string) => Promise<string>
  destroy: () => void
}

interface AIAssistant {
  capabilities: () => Promise<AICapabilities>
  create: () => Promise<AISession>
}

declare global {
  interface Window {
    ai?: {
      assistant?: AIAssistant
    }
  }
}

export async function checkGeminiNanoAvailability(): Promise<{
  available: boolean
  status: string
}> {
  console.log('🔍 Checking Gemini Nano availability...')
  console.log('window.ai exists:', !!window.ai)
  console.log('window.ai.assistant exists:', !!window.ai?.assistant)

  if (!window.ai?.assistant) {
    console.log('❌ Gemini Nano not supported - window.ai.assistant not available')
    return {
      available: false,
      status: 'not-supported',
    }
  }

  try {
    const capabilities = await window.ai.assistant.capabilities()
    console.log('Gemini Nano capabilities:', capabilities)
    return {
      available: capabilities.available !== 'no',
      status: capabilities.available,
    }
  } catch (error) {
    console.error('Error checking Gemini Nano availability:', error)
    return {
      available: false,
      status: 'error',
    }
  }
}

export async function generateBackgroundPromptWithGemini(
  userPrompt: string,
): Promise<string> {
  console.log('🤖 generateBackgroundPromptWithGemini called with:', userPrompt)
  
  if (!window.ai?.assistant) {
    console.error('❌ window.ai.assistant not available')
    throw new Error('Gemini Nano is not available in this browser')
  }

  const capabilities = await window.ai.assistant.capabilities()
  console.log('Gemini Nano capabilities before generation:', capabilities)
  
  if (capabilities.available === 'no') {
    console.error('❌ Gemini Nano not available:', capabilities)
    throw new Error('Gemini Nano is not available on this device')
  }

  let session: AISession | null = null

  try {
    console.log('Creating AI session...')
    session = await window.ai.assistant.create()
    console.log('✅ AI session created successfully')

    const systemPrompt = `You are a creative AI assistant helping users generate beautiful background descriptions for posters and moodboards.

User's input: "${userPrompt}"

Your task: Transform the user's simple prompt into a detailed, vivid description of colors, gradients, and visual atmosphere that would work well as a poster background. Focus on:
- Color palettes (2-4 complementary colors)
- Gradient directions and transitions
- Mood and atmosphere
- Visual textures or patterns

Keep it concise (1-2 sentences) but evocative. Output ONLY the enhanced description without any extra formatting or explanation.`

    console.log('Sending prompt to Gemini Nano...')
    const response = await session.prompt(systemPrompt)
    console.log('✅ Gemini Nano response:', response)
    return response.trim()
  } catch (error) {
    console.error('❌ Error generating with Gemini Nano:', error)
    throw new Error('Failed to generate background description with AI')
  } finally {
    if (session) {
      console.log('Destroying AI session...')
      session.destroy()
    }
  }
}

export async function enhanceQuoteWithGemini(quote: string): Promise<string> {
  if (!window.ai?.assistant) {
    throw new Error('Gemini Nano is not available in this browser')
  }

  let session: AISession | null = null

  try {
    session = await window.ai.assistant.create()

    const systemPrompt = `You are helping enhance a quote for a poster design.

Original quote: "${quote}"

Task: Suggest 2-3 complementary background color schemes or visual themes that would pair beautifully with this quote's tone and message. Be specific about colors (hex codes or color names) and mood.

Format your response as a brief recommendation (2-3 sentences).`

    const response = await session.prompt(systemPrompt)
    return response.trim()
  } catch (error) {
    console.error('Error enhancing quote:', error)
    throw new Error('Failed to enhance quote with AI')
  } finally {
    if (session) {
      session.destroy()
    }
  }
}
