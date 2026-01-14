"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import * as Sentry from "@sentry/nextjs";
import { logger } from "@/utils/logger";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /**
   * Si es true, muestra detalles del error en desarrollo
   */
  showErrorDetails?: boolean;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

/**
 * ErrorBoundary mejorado para manejar errores de React
 * 
 * Captura errores en el árbol de componentes y muestra una UI de error
 * en lugar de crashear toda la aplicación.
 * 
 * @example
 * ```tsx
 * <ErrorBoundary
 *   onError={(error, errorInfo) => {
 *     // Log error to Sentry or other service
 *   }}
 * >
 *   <App />
 * </ErrorBoundary>
 * ```
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Actualiza el state para mostrar la UI de error
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error usando el logger centralizado
    logger.error("Error capturado en ErrorBoundary", error, {
      component: "ErrorBoundary",
      action: "componentDidCatch",
      errorInfo: {
        componentStack: errorInfo.componentStack,
      },
    });

    // Enviar error a Sentry para monitoreo
    try {
      Sentry.captureException(error, {
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
        tags: {
          errorBoundary: true,
        },
      });
    } catch (sentryError) {
      // Si Sentry falla, solo loggear (no romper la app)
      logger.error("Error al enviar a Sentry", sentryError);
    }

    // Llama a la función onError si está definida (permite logging adicional)
    if (this.props.onError) {
      try {
        this.props.onError(error, errorInfo);
      } catch (onErrorError) {
        // Si onError falla, no romper el flujo
        logger.error("Error en callback onError de ErrorBoundary", onErrorError);
      }
    }

    // Guardar errorInfo en el estado para mostrarlo si es necesario
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      // Renderiza la UI de error personalizada
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const showDetails = this.props.showErrorDetails && process.env.NODE_ENV === 'development';

      return (
        <div 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            padding: '2rem',
            textAlign: 'center',
            backgroundColor: '#f5f5f5',
          }}
        >
          <div
            style={{
              maxWidth: '600px',
              width: '100%',
              padding: '2rem',
              backgroundColor: 'white',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
          >
            <h2 style={{ color: '#d32f2f', marginBottom: '1rem' }}>
              Algo salió mal
            </h2>
            <p style={{ color: '#666', marginBottom: '1.5rem' }}>
              Ha ocurrido un error inesperado. Por favor, intenta nuevamente.
            </p>
            
            {showDetails && this.state.error && (
              <details
                style={{
                  marginBottom: '1.5rem',
                  padding: '1rem',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '4px',
                  textAlign: 'left',
                }}
              >
                <summary style={{ cursor: 'pointer', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                  Detalles del error (solo en desarrollo)
                </summary>
                <pre
                  style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontSize: '0.875rem',
                    color: '#d32f2f',
                  }}
                >
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack && (
                    <>
                      {'\n\nComponent Stack:'}
                      {this.state.errorInfo.componentStack}
                    </>
                  )}
                </pre>
              </details>
            )}

            <button
              onClick={this.handleReset}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#1976d2',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500',
                transition: 'background-color 0.2s',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = '#1565c0';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = '#1976d2';
              }}
              onFocus={(e) => {
                e.currentTarget.style.backgroundColor = '#1565c0';
              }}
              onBlur={(e) => {
                e.currentTarget.style.backgroundColor = '#1976d2';
              }}
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
