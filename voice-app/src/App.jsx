import { useState, useCallback, useRef } from 'react'
import { Toaster, toast } from 'react-hot-toast'
import ConfigPanel from './components/ConfigPanel'
import AudioInput from './components/AudioInput'
import ResultViewer from './components/ResultViewer'
import Header from './components/Header'
import './App.css'

const LANGUAGES = [
  'Tamil', 'Hindi', 'English', 'Telugu', 'Kannada', 'Malayalam',
  'Bengali', 'Marathi', 'Gujarati', 'Punjabi', 'Urdu', 'Odia',
  'Arabic', 'Spanish', 'French', 'German', 'Japanese', 'Korean',
  'Chinese', 'Portuguese', 'Russian', 'Italian'
]

function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('voice_api_key') || '')
  const [apiUrl, setApiUrl] = useState(
    () => localStorage.getItem('voice_api_url') || 'https://nontroubling-veiledly-damon.ngrok-free.dev/api/voice-detection'
  )
  const [language, setLanguage] = useState(() => localStorage.getItem('voice_language') || 'Tamil')
  const [audioBase64, setAudioBase64] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const abortRef = useRef(null)

  const handleApiKeyChange = useCallback((val) => {
    setApiKey(val)
    localStorage.setItem('voice_api_key', val)
  }, [])

  const handleApiUrlChange = useCallback((val) => {
    setApiUrl(val)
    localStorage.setItem('voice_api_url', val)
  }, [])

  const handleLanguageChange = useCallback((val) => {
    setLanguage(val)
    localStorage.setItem('voice_language', val)
  }, [])

  const handleAudioLoaded = useCallback((base64, name, size) => {
    setAudioBase64(base64)
    setFileName(name || '')
    setFileSize(size || 0)
    setResult(null)
    setError(null)
  }, [])

  const handleClearAudio = useCallback(() => {
    setAudioBase64('')
    setFileName('')
    setFileSize(0)
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!apiKey.trim()) {
      toast.error('Please enter your API key')
      return
    }
    if (!audioBase64.trim()) {
      toast.error('Please provide audio (MP3 file or Base64)')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      // Use Vite proxy for the default ngrok URL to avoid CORS
      let fetchUrl = apiUrl
      const defaultNgrok = 'https://nontroubling-veiledly-damon.ngrok-free.dev'
      if (apiUrl.startsWith(defaultNgrok)) {
        fetchUrl = apiUrl.replace(defaultNgrok, '')
      }

      const res = await fetch(fetchUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'ngrok-skip-browser-warning': 'true',
        },
        body: JSON.stringify({
          language,
          audioFormat: 'mp3',
          audioBase64: audioBase64.trim(),
        }),
        signal: controller.signal,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}: ${res.statusText}`)
      }

      setResult(data)
      toast.success('Analysis complete!')
    } catch (err) {
      if (err.name === 'AbortError') return
      const msg = err.message || 'Something went wrong'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }, [apiKey, apiUrl, audioBase64, language])

  const handleCancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      setLoading(false)
      toast('Request cancelled', { icon: '🚫' })
    }
  }, [])

  const isReady = apiKey.trim().length > 0 && audioBase64.trim().length > 0

  return (
    <div className="app">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#222233',
            color: '#e8e8f0',
            border: '1px solid rgba(255,255,255,0.06)',
            fontFamily: "'Outfit', sans-serif",
            fontSize: '14px',
          },
        }}
      />

      <Header apiKey={apiKey} />

      <main className="main-content">
        <div className="sidebar">
          <ConfigPanel
            apiKey={apiKey}
            apiUrl={apiUrl}
            language={language}
            languages={LANGUAGES}
            onApiKeyChange={handleApiKeyChange}
            onApiUrlChange={handleApiUrlChange}
            onLanguageChange={handleLanguageChange}
          />

          <AudioInput
            audioBase64={audioBase64}
            fileName={fileName}
            fileSize={fileSize}
            onAudioLoaded={handleAudioLoaded}
            onClear={handleClearAudio}
          />

          <button
            className="submit-btn"
            disabled={!isReady || loading}
            onClick={loading ? handleCancel : handleSubmit}
          >
            {loading ? (
              <>
                <span className="spinner" />
                Analyzing… Click to Cancel
              </>
            ) : (
              <>
                <span>🎙</span>
                Detect Voice
              </>
            )}
          </button>
        </div>

        <div className="result-area">
          <ResultViewer result={result} error={error} loading={loading} />
        </div>
      </main>
    </div>
  )
}

export default App
