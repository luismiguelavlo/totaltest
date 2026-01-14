"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import { DESKTOP_BREAKPOINT } from "@/config/routes.config";
import styles from "./page.module.scss";

// ✅ OPTIMIZADO: Lazy load de OutOfScreen - Solo se carga cuando es desktop
// Esto reduce el bundle inicial ya que OutOfScreen es pesado (muchas imágenes y animaciones)
const OutOfScreen = dynamic(
  () => import("./_components/OutOfScreen/OutOfScreen"),
  {
    ssr: false, // No renderizar en servidor ya que depende de window.innerWidth
    loading: () => null,
  }
);

export default function Home() {
  const router = useRouter();
  const [isDesktop, setIsDesktop] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Marcar como montado para evitar problemas de hidratación
    setMounted(true);

    let resizeTimeout: NodeJS.Timeout | null = null;
    let previousIsDesktop = false;

    // Detectar si la pantalla es desktop usando breakpoint compartido
    const checkScreenSize = () => {
      const width = window.innerWidth;
      const isDesktopSize = width >= DESKTOP_BREAKPOINT;
      const changed = previousIsDesktop !== isDesktopSize;
      
      if (changed) {
        previousIsDesktop = isDesktopSize;
      }
      
      setIsDesktop(isDesktopSize);
    };

    // Función con debounce
    const handleResize = () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = setTimeout(() => {
        checkScreenSize();
      }, 150); // Debounce de 150ms
    };

    // Verificar al montar
    checkScreenSize();

    // Escuchar cambios de tamaño de ventana con debounce
    window.addEventListener("resize", handleResize);

    return () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    // Solo ejecutar en cliente
    if (typeof window === 'undefined') return;

    // Si no es desktop y ya está montado, mantener el comportamiento original
    if (mounted && !isDesktop) {
      const timer = setTimeout(() => {
        // Solo redirigir si no estamos ya en /login-options
        if (window.location.pathname !== "/login-options") {
        router.push("/login-options");
        }
      }, 2000);

      return () => {
        clearTimeout(timer);
      };
    }

    // Si es desktop, prevenir navegación a /login-options
    if (mounted && isDesktop) {
      // Verificar inmediatamente si ya están en /login-options y redirigir a /
      if (window.location.pathname === "/login-options") {
        router.replace("/");
        return; // Salir temprano para evitar agregar listeners innecesarios
      }

      // Si ya estamos en /, no hacer nada más (evitar loops)
      if (window.location.pathname === "/") {
        return;
      }

      // Interceptar cualquier intento de navegación a /login-options
      const handleRouteChange = () => {
        const currentPath = window.location.pathname;
        if (currentPath === "/login-options") {
          router.replace("/");
        }
      };

      // Escuchar cambios de ruta (solo popstate, no todos los cambios)
      window.addEventListener("popstate", handleRouteChange);

      return () => {
        window.removeEventListener("popstate", handleRouteChange);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktop, mounted]); // Remover router de dependencias para evitar loops

  // Si aún no está montado, mostrar la pantalla de inicio normal
  if (!mounted) {
    return (
      <ErrorBoundary
        onError={(error, errorInfo) => {
          logger.error("Error en HomePage", error, {
            component: "HomePage",
            action: "error-boundary",
            errorInfo,
          });
        }}
      >
        <div className={styles.homeContainer}>
        <div className={styles.logoContainer}>
          <div className={styles.logoWrapper}>
            <Image
              src="/imgs/total-vertical.svg"
              alt="Logo Total"
              width={200}
              height={200}
              className={styles.logoSvg}
              priority
            />
          </div>
        </div>
      </div>
      </ErrorBoundary>
    );
  }

  // Si es desktop, mostrar OutOfScreen
  if (isDesktop) {
    return (
      <ErrorBoundary
        onError={(error, errorInfo) => {
          logger.error("Error en HomePage (OutOfScreen)", error, {
            component: "HomePage",
            action: "error-boundary",
            errorInfo,
          });
        }}
      >
        <OutOfScreen />
      </ErrorBoundary>
    );
  }

  // Si no es desktop, mostrar la pantalla de inicio normal
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en HomePage", error, {
          component: "HomePage",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <div className={styles.homeContainer}>
      <div className={styles.logoContainer}>
        <div className={styles.logoWrapper}>
          <Image
            src="/imgs/total-vertical.svg"
            alt="Logo Total"
            width={200}
            height={200}
            className={styles.logoSvg}
            priority
          />
        </div>
      </div>
      </div>
    </ErrorBoundary>
  );
}
