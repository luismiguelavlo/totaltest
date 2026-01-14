import { useCallback } from "react";

interface ErrorHandlerOptions {
  component?: string;
  action?: string;
  additionalData?: Record<string, any>;
}

export const useErrorHandler = () => {
  const handleError = useCallback((
    error: unknown, 
    options: ErrorHandlerOptions = {}
  ) => {
    const { component = "Unknown", action = "Unknown", additionalData } = options;
    
    // Crear objeto de error estructurado
    const errorData = {
      message: error instanceof Error ? error.message : String(error),
      component,
      action,
      additionalData,
      timestamp: new Date().toISOString(),
      stack: error instanceof Error ? error.stack : undefined,
    };

    // Aquí se puede integrar con servicios de logging como Sentry
    // Sentry.captureException(error, {
    //   tags: {
    //     component,
    //     action,
    //   },
    //   extra: additionalData,
    // });

    // Lanzar error para que sea capturado por Error Boundary
    throw new Error(`Error en ${component}: ${errorData.message}`);
  }, []);

  const handleAsyncError = useCallback(async (
    asyncFn: () => Promise<void>,
    options: ErrorHandlerOptions = {}
  ) => {
    try {
      await asyncFn();
    } catch (error) {
      handleError(error, options);
    }
  }, [handleError]);

  return {
    handleError,
    handleAsyncError,
  };
};
