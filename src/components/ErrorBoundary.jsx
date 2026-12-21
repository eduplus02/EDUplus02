import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Hata yakalandığında state'i güncelle
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Konsola detaylı yazdır
    console.error('🚨 ErrorBoundary HATA YAKALADI:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: '20px',
            backgroundColor: '#060913',
            color: 'white',
            minHeight: '100vh',
            fontFamily: 'sans-serif',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '600px',
              backgroundColor: '#0b1020',
              padding: '24px',
              borderRadius: '16px',
              border: '2px solid #ef4444',
              boxSizing: 'border-box',
            }}
          >
            <h1
              style={{
                color: '#ef4444',
                marginBottom: '16px',
                fontSize: '20px',
              }}
            >
              🚨 ErrorBoundary Çalıştı!
            </h1>
            <p
              style={{
                color: '#94a3b8',
                marginBottom: '16px',
                fontSize: '14px',
                lineHeight: '1.5',
              }}
            >
              Uygulamada bir hata oluştu ama sistem çökmedi. Bu ekranı
              görüyorsanız ErrorBoundary görevini yapıyor demektir.
            </p>
            <pre
              style={{
                backgroundColor: '#080d1a',
                padding: '12px',
                borderRadius: '8px',
                overflowX: 'auto',
                color: '#fca5a5',
                fontSize: '12px',
                marginBottom: '16px',
                maxWidth: '100%',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {this.state.error?.toString() || 'Bilinmeyen hata'}
            </pre>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              style={{
                padding: '12px 24px',
                backgroundColor: '#6366f1',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '14px',
                width: '100%',
                minHeight: '44px',
              }}
            >
              Tekrar Dene
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;