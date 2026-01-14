"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { Dialog, Button } from "@/utils/primeReactLazy";
import styles from "./UnderDevelopmentModal.module.scss";

interface UnderDevelopmentModalProps {
  visible: boolean;
  onHide: () => void;
  icon: string;
  title: string;
  subtitle: string;
  buttonLabel?: string;
}

/**
 * Modal reutilizable para mostrar funciones en desarrollo
 * 
 * Este componente muestra un modal informativo cuando una funcionalidad
 * está en desarrollo. Incluye un icono, título, subtítulo y un botón
 * para cerrar el modal.
 * 
 * @param visible - Controla la visibilidad del modal
 * @param onHide - Callback cuando se cierra el modal
 * @param icon - Ruta del icono SVG a mostrar
 * @param title - Título del modal
 * @param subtitle - Subtítulo/descripción del modal
 * @param buttonLabel - Texto del botón (por defecto: "Salir")
 * 
 * @example
 * ```tsx
 * <UnderDevelopmentModal
 *   visible={showModal}
 *   onHide={() => setShowModal(false)}
 *   icon="/imgs/cultura.svg"
 *   title="🚧 Función en desarrollo 🚧"
 *   subtitle="Nuestro equipo técnico está trabajando para ofrecerte una mejor experiencia muy pronto."
 * />
 * ```
 */
const UnderDevelopmentModal: React.FC<UnderDevelopmentModalProps> = ({
  visible,
  onHide,
  icon,
  title,
  subtitle,
  buttonLabel = "Salir",
}) => {
  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('UnderDevelopmentModal')
        ) as HTMLElement | undefined;
        
        if (maskElement) {
          // Aplicar backdrop-filter directamente con JavaScript
          maskElement.style.setProperty('backdrop-filter', 'blur(10px)', 'important');
          maskElement.style.setProperty('-webkit-backdrop-filter', 'blur(10px)', 'important');
        }
      };
      
      // Aplicar inmediatamente y también después de un pequeño delay para asegurar que PrimeReact haya renderizado
      applyBlur();
      const timeoutId = setTimeout(applyBlur, 100);
      
      return () => {
        clearTimeout(timeoutId);
      };
    }
  }, [visible, styles.mask]);

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal={true}
      dismissableMask={true}
      closable={false}
      showHeader={false}
      contentClassName={styles.dialogContent}
      className={styles.dialog}
      // Clase para el mask de fondo con efecto blur
      maskClassName={`${styles.mask} UnderDevelopmentModal`}
      // Z-index alto para asegurar que esté por encima de otros elementos
      baseZIndex={1000000000001}
      // Montar el Dialog en body para evitar problemas de apilamiento
      appendTo={typeof window !== "undefined" ? document.body : undefined}
      // Bloquear scroll del fondo cuando el modal está abierto
      blockScroll={true}
      draggable={false}
      resizable={false}
    >
      <div className={styles.container}>
        {/* SVG Icon */}
        <div className={styles.iconContainer}>
          <Image
            src={icon}
            alt="Función en desarrollo"
            width={240}
            height={240}
            className={styles.icon}
          />
        </div>

        {/* Título */}
        <h2 className="dialogTitle">{title}</h2>

        {/* Subtítulo */}
        <p className="dialogSubtitle2">{subtitle}</p>

        {/* Botón primario */}
        <Button
          label={buttonLabel}
          onClick={onHide}
          className="p-button-primary"
        />
      </div>
    </Dialog>
  );
};

export default UnderDevelopmentModal;

