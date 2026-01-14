import React, { useEffect, useState } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { logger } from "@/utils/logger";
import styles from "./SuccessDialog.module.scss";

interface SuccessDialogProps {
  visible: boolean;
  onHide: () => void;
  onConfirm?: () => void | Promise<void>;
}

export const SuccessDialog: React.FC<SuccessDialogProps> = ({ visible, onHide, onConfirm }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleIngresarClick = async () => {
    if (isLoading) return; // Prevenir múltiples clics
    
    setIsLoading(true);
    
    try {
      // Si hay un callback personalizado, usarlo (puede ser async)
      if (onConfirm) {
        await onConfirm();
      }
      // Esperar un pequeño delay para que la navegación comience antes de cerrar el dialog
      // Esto asegura que el usuario vea el loading durante la transición
      await new Promise(resolve => setTimeout(resolve, 300));
      // Cerrar el dialog después de que la navegación haya comenzado
      onHide();
    } catch (error) {
      // Loggear el error para debugging y monitoreo
      logger.error("Error en SuccessDialog al ejecutar onConfirm", error as Error, {
        component: "SuccessDialog",
        action: "handleIngresarClick",
      });
      // Si hay error, permitir que el usuario intente de nuevo
      setIsLoading(false);
    }
  };

  // Aplicar backdrop-filter directamente con JavaScript para asegurar que funcione
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('SuccessDialog')
        ) as HTMLElement | undefined;
        
        if (maskElement) {
          // Aplicar backdrop-filter directamente con JavaScript
          maskElement.style.setProperty('backdrop-filter', 'blur(10px)', 'important');
          maskElement.style.setProperty('-webkit-backdrop-filter', 'blur(10px)', 'important');
        }
      };
      
      // Aplicar inmediatamente y también después de un pequeño delay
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
      modal
      dismissableMask={false}
      closable={false}
      maskClassName={styles.mask}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      position="center"
      appendTo={globalThis.window?.document?.body}
      blockScroll={true}
      draggable={false}
      resizable={false}
    >
      <div className={styles.container}>
        {/* Imagen de éxito */}
        <div className={styles.imageContainer}>
          <img 
            src="/imgs/register_success.gif" 
            alt="Registro exitoso" 
            className={styles.successImage}
            loading="eager"
            decoding="async"
            draggable={false}
            onLoad={() => {
              // Imagen cargada correctamente
              logger.info("Imagen de éxito cargada correctamente", {
                component: "SuccessDialog",
                action: "imageLoad",
                imagePath: "/imgs/register_success.gif",
              });
            }}
            onError={(e) => {
              logger.error("Error al cargar imagen de éxito", new Error("Imagen no encontrada"), {
                component: "SuccessDialog",
                action: "imageLoad",
                imagePath: "/imgs/register_success.gif",
              });
              // Fallback: mostrar mensaje de error en lugar de ocultar
              const imgElement = e.target as HTMLImageElement;
              imgElement.style.display = 'none';
              const container = imgElement.parentElement;
              if (container) {
                container.innerHTML = '<p style="color: #F67277; text-align: center;">Error al cargar imagen</p>';
              }
            }}
          />
        </div>

        {/* Título */}
        <h2 className={styles.title}>
          ¡Registro exitoso!
        </h2>

        {/* Subtítulo */}
        <p className={styles.subtitle}>
        Configura tus alertas personalizadas y ten el control total de tus trámites vehiculares.
        </p>

        {/* Botón */}
        <Button
          className="p-button-primary"
          label={isLoading ? "Cargando..." : "Ingresar a Total"}
          onClick={handleIngresarClick}
          disabled={isLoading}
          loading={isLoading}
        />
      </div>
    </Dialog>
  );
};
