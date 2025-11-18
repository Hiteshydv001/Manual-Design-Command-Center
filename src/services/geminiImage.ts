export type GeminiBackgroundOptions = {
  prompt: string
  abortSignal?: AbortSignal
}

type GeminiImageResponse = {
  data?: Array<{ b64_json?: string; mime_type?: string }>
  error?: { message?: string; code?: number } & Record<string, unknown>
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/imagegeneration@002:generateImage'

export async function generateGeminiBackground({
  prompt,
  abortSignal,
}: GeminiBackgroundOptions): Promise<{ dataUrl: string; mimeType: string }> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY

  if (!apiKey) {
    throw new Error(
      'Missing VITE_GEMINI_API_KEY. Add your Gemini API key to a .env file (VITE_GEMINI_API_KEY=...) and restart the dev server.',
    )
  }

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: {
        text: prompt,
      },
    }),
    signal: abortSignal,
  })

  const payload = (await response.json()) as GeminiImageResponse

  if (!response.ok) {
    const message = payload?.error?.message || `Gemini request failed with status ${response.status}`
    throw new Error(message)
  }

  const image = payload?.data?.[0]
  if (!image?.b64_json) {
    throw new Error('Gemini did not return image data. Try refining your prompt.')
  }

  const mimeType = image.mime_type || 'image/png'
  const dataUrl = `data:${mimeType};base64,${image.b64_json}`

  return { dataUrl, mimeType }
}
