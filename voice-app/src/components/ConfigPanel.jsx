import { useState, useEffect } from 'react'

function ConfigPanel({
  apiKey, apiUrl, language, languages,
  onApiKeyChange, onApiUrlChange, onLanguageChange,
}) {
  const [showKey, setShowKey] = useState(false)
  const [keySaved, setKeySaved] = useState(false)
  const [urlSaved, setUrlSaved] = useState(false)

  useEffect(() => {
    if (!apiKey) return
    setKeySaved(true)
    const t = setTimeout(() => setKeySaved(false), 2000)
    return () => clearTimeout(t)
  }, [apiKey])

  useEffect(() => {
    if (!apiUrl) return
    setUrlSaved(true)
    const t = setTimeout(() => setUrlSaved(false), 2000)
    return () => clearTimeout(t)
  }, [apiUrl])

  const maskedKey = apiKey
    ? apiKey.slice(0, 4) + '•'.repeat(Math.max(0, apiKey.length - 8)) + apiKey.slice(-4)
    : ''

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-icon config">⚙</div>
        <span className="panel-title">Configuration</span>
        <span className="panel-badge">Persisted</span>
      </div>
      <div className="panel-body">
        {/* API Key */}
        <div className="form-group">
          <label className="form-label">API Key</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showKey ? 'text' : 'password'}
              className="form-input api-key"
              placeholder="sk_xxxxxxxxxxxxxxxx"
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowKey((p) => !p)}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '14px',
                padding: '4px',
              }}
              title={showKey ? 'Hide' : 'Show'}
            >
              {showKey ? '🙈' : '👁'}
            </button>
          </div>
          {keySaved && apiKey && (
            <span className="saved-indicator">✓ Saved to localStorage</span>
          )}
        </div>

        {/* API URL */}
        <div className="form-group">
          <label className="form-label">Endpoint URL</label>
          <input
            type="url"
            className="form-input"
            placeholder="https://your-api.ngrok.dev/api/voice-detection"
            value={apiUrl}
            onChange={(e) => onApiUrlChange(e.target.value)}
          />
          {urlSaved && apiUrl && (
            <span className="saved-indicator">✓ Saved</span>
          )}
        </div>

        {/* Language */}
        <div className="form-group">
          <label className="form-label">Language</label>
          <select
            className="form-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
          <div className="form-hint">Detection language for audio analysis</div>
        </div>
      </div>
    </div>
  )
}

export default ConfigPanel
