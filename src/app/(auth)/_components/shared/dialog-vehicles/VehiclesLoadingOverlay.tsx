import React from "react";
import styles from "./VehiclesLoadingOverlay.module.scss";

interface VehiclesLoadingOverlayProps {
  visible: boolean;
}

/**
 * Componente de loading overlay para mostrar mientras se crean los vehículos.
 * Muestra el logo animado con fondo borroso.
 */
export const VehiclesLoadingOverlay: React.FC<VehiclesLoadingOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className={styles.loadingOverlay}>
      <div className={styles.mask} />
      <div className={styles.loadingContent}>
        <img
          src="/imgs/Diseño logo.gif"
          alt="Cargando..."
          className={styles.loadingGif}
        />
      </div>
    </div>
  );
};

