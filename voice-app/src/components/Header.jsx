function Header({ apiKey }) {
  const hasKey = apiKey.trim().length > 0

  return (
    <header className="header">
      <div className="header-brand">
        <div className="header-logo">V</div>
        <div>
          <div className="header-title">VoiceDetect Studio</div>
          <div className="header-subtitle">AI Voice Analysis</div>
        </div>
      </div>
      <div className="header-status">
        <span className={`status-dot ${hasKey ? '' : 'disconnected'}`} />
        {hasKey ? 'API Connected' : 'No API Key'}
      </div>
    </header>
  )
}

export default Header
