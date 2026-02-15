import { useState, useMemo, useCallback } from 'react'
import { toast } from 'react-hot-toast'

/** Syntax-highlight JSON string */
function syntaxHighlight(json) {
  if (typeof json !== 'string') json = JSON.stringify(json, null, 2)
  return json.replace(
    /("(\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'json-number'
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'json-key' : 'json-string'
      } else if (/true|false/.test(match)) {
        cls = 'json-boolean'
      } else if (/null/.test(match)) {
        cls = 'json-null'
      }
      return `<span class="${cls}">${match}</span>`
    }
  )
}

/** Try to extract meaningful summary fields from any JSON response */
function extractSummary(data) {
  const cards = []
  if (!data || typeof data !== 'object') return cards

  const flat = flattenObject(data)

  // Look for common patterns
  const patterns = [
    { keys: ['status', 'success', 'result'], label: 'Status', style: 'success' },
    { keys: ['confidence', 'score', 'probability'], label: 'Confidence', style: 'accent' },
    { keys: ['language', 'lang', 'detected_language'], label: 'Language', style: 'purple' },
    { keys: ['duration', 'length', 'audio_duration'], label: 'Duration', style: 'warning' },
    { keys: ['speaker', 'voice', 'type', 'voice_type', 'prediction', 'label', 'class'], label: 'Detection', style: 'accent' },
    { keys: ['message', 'description'], label: 'Message', style: '' },
  ]

  for (const pattern of patterns) {
    for (const key of pattern.keys) {
      const found = Object.entries(flat).find(
        ([k]) => k.toLowerCase().includes(key)
      )
      if (found) {
        const val = found[1]
        const displayVal = typeof val === 'number'
          ? val % 1 !== 0 ? (val * 100).toFixed(1) + '%' : val
          : String(val)
        cards.push({
          label: pattern.label || found[0],
          value: displayVal,
          style: pattern.style,
        })
        break
      }
    }
  }

  // If we found nothing, show top-level keys
  if (cards.length === 0) {
    Object.entries(data).slice(0, 5).forEach(([key, val]) => {
      cards.push({
        label: key,
        value: typeof val === 'object' ? JSON.stringify(val).slice(0, 30) : String(val),
        style: '',
      })
    })
  }

  return cards
}

function flattenObject(obj, prefix = '') {
  const result = {}
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(result, flattenObject(val, path))
    } else {
      result[path] = val
    }
  }
  return result
}

/** Extract explanation-like text from the result */
function extractExplanation(data) {
  if (!data || typeof data !== 'object') return null
  const flat = flattenObject(data)
  const explanationKeys = ['explanation', 'description', 'summary', 'message', 'detail', 'reason', 'analysis', 'text']
  for (const key of explanationKeys) {
    const found = Object.entries(flat).find(
      ([k, v]) => k.toLowerCase().includes(key) && typeof v === 'string' && v.length > 20
    )
    if (found) return { title: found[0], text: found[1] }
  }
  return null
}

function ResultViewer({ result, error, loading }) {
  const [copied, setCopied] = useState(false)

  const summaryCards = useMemo(() => (result ? extractSummary(result) : []), [result])
  const explanation = useMemo(() => (result ? extractExplanation(result) : null), [result])
  const jsonHtml = useMemo(
    () => (result ? syntaxHighlight(JSON.stringify(result, null, 2)) : ''),
    [result]
  )

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(JSON.stringify(result, null, 2))
    setCopied(true)
    toast.success('JSON copied!')
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  // Loading state
  if (loading) {
    return (
      <div className="panel">
        <div className="panel-header">
          <div className="panel-icon result">📊</div>
          <span className="panel-title">Analysis Result</span>
          <span className="panel-badge">Processing</span>
        </div>
        <div className="panel-body">
          <div className="loading-skeleton">
            <div className="skeleton-bar" />
            <div className="skeleton-bar" />
            <div className="skeleton-bar" />
            <div className="skeleton-bar" />
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="panel">
        <div className="panel-header">
          <div className="panel-icon" style={{ background: 'var(--accent-red-dim)', color: 'var(--accent-red)' }}>✕</div>
          <span className="panel-title">Error</span>
        </div>
        <div className="panel-body">
          <div className="error-display">
            <div className="error-title">⚠ Request Failed</div>
            <div className="error-message">{error}</div>
          </div>
        </div>
      </div>
    )
  }

  // Empty state
  if (!result) {
    return (
      <div className="panel">
        <div className="panel-header">
          <div className="panel-icon result">📊</div>
          <span className="panel-title">Analysis Result</span>
        </div>
        <div className="panel-body">
          <div className="result-empty">
            <div className="result-empty-icon">🎧</div>
            <div className="result-empty-text">No analysis yet</div>
            <div className="result-empty-hint">
              Configure your API key, provide audio input, then click "Detect Voice" to see results here.
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Result state
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-icon result">📊</div>
        <span className="panel-title">Analysis Result</span>
        <span className="panel-badge" style={{ background: 'var(--accent-green-dim)', color: 'var(--accent-green)' }}>
          Complete
        </span>
      </div>
      <div className="panel-body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Summary Cards */}
          {summaryCards.length > 0 && (
            <div className="result-summary">
              {summaryCards.map((card, i) => (
                <div key={i} className="summary-card">
                  <div className="summary-label">{card.label}</div>
                  <div className={`summary-value ${card.style}`}>
                    {card.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Explanation */}
          {explanation && (
            <div className="explanation-section">
              <div className="explanation-title">
                💡 {explanation.title}
              </div>
              <div className="explanation-text">{explanation.text}</div>
            </div>
          )}

          {/* Full JSON */}
          <div className="json-viewer">
            <div className="json-toolbar">
              <span className="json-toolbar-label">Response JSON</span>
              <button className="json-copy-btn" onClick={handleCopy}>
                {copied ? '✓ Copied' : '📋 Copy'}
              </button>
            </div>
            <div className="json-block">
              <pre dangerouslySetInnerHTML={{ __html: jsonHtml }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResultViewer
