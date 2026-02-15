import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

function AudioInput({ audioBase64, fileName, fileSize, onAudioLoaded, onClear }) {
  const [tab, setTab] = useState('file') // 'file' | 'base64'
  const [converting, setConverting] = useState(false)

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file) return
    setConverting(true)
    try {
      const base64 = await fileToBase64(file)
      onAudioLoaded(base64, file.name, file.size)
    } catch {
      console.error('Failed to convert file')
    } finally {
      setConverting(false)
    }
  }, [onAudioLoaded])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/mpeg': ['.mp3'],
      'audio/mp3': ['.mp3'],
      'audio/wav': ['.wav'],
      'audio/ogg': ['.ogg'],
    },
    maxFiles: 1,
    multiple: false,
  })

  const handleBase64Change = useCallback((e) => {
    const val = e.target.value
    onAudioLoaded(val, '', 0)
  }, [onAudioLoaded])

  const handlePasteFromClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim()) {
        onAudioLoaded(text.trim(), 'clipboard-paste', text.trim().length)
      }
    } catch {
      console.error('Clipboard access denied')
    }
  }, [onAudioLoaded])

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-icon audio">🎵</div>
        <span className="panel-title">Audio Input</span>
        <span className="panel-badge">{audioBase64 ? 'Ready' : 'Empty'}</span>
      </div>
      <div className="panel-body">
        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab ${tab === 'file' ? 'active' : ''}`}
            onClick={() => setTab('file')}
          >
            📁 MP3 File
          </button>
          <button
            className={`tab ${tab === 'base64' ? 'active' : ''}`}
            onClick={() => setTab('base64')}
          >
            📋 Base64 Text
          </button>
        </div>

        {/* File Upload */}
        {tab === 'file' && (
          <div>
            <div
              {...getRootProps()}
              className={`dropzone ${isDragActive ? 'drag-active' : ''}`}
            >
              <input {...getInputProps()} />
              <div className="dropzone-icon">
                {converting ? '⏳' : isDragActive ? '📥' : '🎙'}
              </div>
              <div className="dropzone-text">
                {converting
                  ? 'Converting to Base64...'
                  : isDragActive
                    ? 'Drop your audio file here'
                    : 'Drag & drop MP3 or click to browse'}
              </div>
              <div className="dropzone-hint">
                Supports .mp3, .wav, .ogg
              </div>
            </div>

            {fileName && audioBase64 && (
              <div className="file-loaded">
                <div className="file-icon">♪</div>
                <div className="file-info">
                  <div className="file-name">{fileName}</div>
                  <div className="file-size">
                    {fileSize > 0 ? formatBytes(fileSize) : ''} → {formatBytes(audioBase64.length)} base64
                  </div>
                </div>
                <button className="file-remove" onClick={onClear} title="Remove">
                  ✕
                </button>
              </div>
            )}
          </div>
        )}

        {/* Base64 Paste */}
        {tab === 'base64' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
              <button
                onClick={handlePasteFromClipboard}
                style={{
                  padding: '6px 12px',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                📋 Paste from Clipboard
              </button>
            </div>
            <textarea
              className="base64-textarea"
              placeholder="Paste your base64-encoded audio string here..."
              value={audioBase64}
              onChange={handleBase64Change}
              spellCheck={false}
            />
            {audioBase64 && (
              <div className="base64-length">
                {audioBase64.length.toLocaleString()} characters
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AudioInput
