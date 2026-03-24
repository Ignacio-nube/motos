import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo)
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl m-4 text-red-200">
          <div className="flex items-center gap-3 text-red-400 font-bold mb-2">
            <AlertTriangle className="w-5 h-5" />
            Algo falló en el panel de administrador
          </div>
          <p className="text-sm opacity-80 mb-4">
            Un error inesperado causó que esta sección se cerrara para proteger los datos.
          </p>
          <pre className="p-4 bg-black/40 rounded-lg text-xs overflow-auto font-mono text-red-300">
            {this.state.error?.message}
            {'\n\n'}
            {this.state.error?.stack}
          </pre>
          <button
            className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-sm font-semibold transition-colors"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Intentar de nuevo
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
