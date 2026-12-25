import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { reset } from './game/storage'
import './index.css'

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: '2rem',
          background: '#090f16',
          color: '#f1eee4',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: '34rem',
            background: '#171e27',
            border: '1px solid #414c59',
            borderRadius: '10px',
            padding: '1.5rem',
          }}
        >
          <h2 style={{ margin: '0 0 0.75rem', color: '#ff836f' }}>画面加载异常</h2>
          <p style={{ color: '#c0cbd4', lineHeight: 1.6, margin: '0 0 1rem' }}>
            {this.state.error.message || '未知运行时错误'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button onClick={() => location.reload()}>刷新重试</button>
            <button
              className="danger"
              onClick={() => {
                reset()
                location.reload()
              }}
            >
              重置存档并重启
            </button>
          </div>
        </div>
      </div>
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
)
