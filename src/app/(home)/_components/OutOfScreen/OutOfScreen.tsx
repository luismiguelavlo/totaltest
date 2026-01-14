"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import styles from "./OutOfScreen.module.scss";

// Imágenes desde Figma
const imgTexture = "https://www.figma.com/api/mcp/asset/7c3bf1f6-8738-4435-a750-467c5adc1518";
const imgImage2 = "https://www.figma.com/api/mcp/asset/46446fc1-390b-4dcc-9ab1-36f9f8e48668";
const imgEllipse7 = "https://www.figma.com/api/mcp/asset/c57045e2-1e85-4bbb-8c3a-d7e5630f6baf";
const imgEllipse6 = "https://www.figma.com/api/mcp/asset/a972ad37-420c-4a43-9130-ad3ba56358b8";
const imgFrame26087361 = "https://www.figma.com/api/mcp/asset/392f3cfd-f265-4da0-9119-cd8c784644cb";

type NoiseProps = {
  className?: string;
};

const Noise: React.FC<NoiseProps> = ({ className }) => {
  return (
    <div className={`${styles.noise} ${className ?? ""}`}>
      <div
        className={styles.texture}
        style={{ backgroundImage: `url("${imgTexture}")` }}
      />
    </div>
  );
};

type BackgroundAnimationProps = {
  className?: string;
};

const BackgroundAnimation: React.FC<BackgroundAnimationProps> = ({ className }) => {
  return (
    <div className={`${styles.backgroundAnimation} ${className ?? ""}`}>
      <div className={styles.ellipse7}>
        <Image 
          className={styles.ellipseImg} 
          alt="" 
          src={imgEllipse7}
          width={330}
          height={330}
          loading="lazy"
          unoptimized
        />
      </div>
      <div className={styles.ellipse6}>
        <Image 
          className={styles.ellipseImg} 
          alt="" 
          src={imgEllipse6}
          width={411}
          height={411}
          loading="lazy"
          unoptimized
        />
      </div>
    </div>
  );
};

const OutOfScreen: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();

  // Prevenir navegación a /login-options u otras rutas cuando se muestra OutOfScreen
  React.useEffect(() => {
    // Solo ejecutar en cliente
    if (typeof window === "undefined") return;

    // Si están en una ruta diferente a /, redirigir a / (solo una vez)
    if (pathname !== "/") {
      // Usar replace para evitar agregar al historial
      router.replace("/");
      return;
    }

    // Interceptar navegación mediante eventos del navegador (solo popstate)
    const handleRouteChange = (event: PopStateEvent) => {
      // Prevenir el comportamiento por defecto solo si no estamos en /
      const currentPath = window.location.pathname;
      if (currentPath !== "/") {
        // Prevenir que el navegador navegue
        event.preventDefault();
        router.replace("/");
      }
    };

    // Escuchar cambios de ruta (botón atrás/adelante)
    window.addEventListener("popstate", handleRouteChange);

    return () => {
      window.removeEventListener("popstate", handleRouteChange);
    };
    // Solo ejecutar cuando pathname cambia, no cuando router cambia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const handleWebsiteClick = () => {
    // SEGURIDAD: Usar elemento <a> con rel="noopener noreferrer" para prevenir
    // que la nueva ventana acceda al objeto window.opener de la ventana original
    const link = document.createElement("a");
    link.href = "https://www.totalapp.com.co";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  };

  return (
    <div className={styles.outOfScreen}>
      <BackgroundAnimation className={styles.backgroundAnimationContainer} />
      <div className={styles.noiseOverlay}>
        <Noise />
      </div>
      <div className={styles.contentContainer}>
        <div className={styles.contentWrapper}>
          <div className={styles.iconContainer}>
            <Image 
              alt="Total App Logo" 
              className={styles.mainIcon} 
              src={imgFrame26087361}
              width={176}
              height={160}
              loading="eager"
              priority
              unoptimized
            />
          </div>
          <p className={styles.title}>
            Accede desde tu móvil a través de la App Total
          </p>
          <div className={styles.image2Container}>
            <Image 
              alt="QR Code" 
              className={styles.image2} 
              src={imgImage2}
              width={138}
              height={138}
              loading="lazy"
              unoptimized
            />
          </div>
          <p className={styles.waitingText}>¡Te esperamos!</p>
          <button
            className={styles.websiteButton}
            onClick={handleWebsiteClick}
            aria-label="Visitar www.totalapp.com.co"
            tabIndex={0}
          >
            <p className={styles.websiteButtonText}>www.totalapp.com.co</p>
            <div className={styles.websiteButtonShadow} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutOfScreen;
