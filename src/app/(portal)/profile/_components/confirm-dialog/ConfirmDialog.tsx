import React, { useEffect } from "react";
import { Dialog, Button } from "@/utils/primeReactLazy";
import styles from "./ConfirmDialog.module.scss";

interface ConfirmDialogProps {
  visible: boolean;
  onHide: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  svgIcon: React.ReactNode;
  title: string;
  subtitle: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmButtonType?: 'secondary' | 'transparent';
}

/**
 * Dialog de confirmación reutilizable con SVG, título y subtítulo
 * 
 * @param visible - Controla la visibilidad del dialog
 * @param onHide - Callback cuando se cierra el dialog
 * @param onConfirm - Callback cuando se confirma la acción (botón secundario/transparente - segundo)
 * @param onCancel - Callback cuando se cancela la acción (botón primario - primero)
 * @param svgIcon - Nodo React con el SVG a mostrar
 * @param title - Título del dialog
 * @param subtitle - Subtítulo del dialog
 * @param confirmLabel - Texto del botón de confirmación (por defecto: "Desconectarme")
 * @param cancelLabel - Texto del botón de cancelar primario (por defecto: "Cancelar")
 * @param confirmButtonType - Tipo de botón de confirmación: 'secondary' o 'transparent' (por defecto: 'secondary')
 * 
 * @example
 * ```tsx
 * // Ejemplo con botón secundario (logout)
 * <ConfirmDialog
 *   visible={showDialog}
 *   onHide={() => setShowDialog(false)}
 *   onConfirm={() => {
 *     handleLogout();
 *     router.push("/");
 *   }}
 *   onCancel={() => setShowDialog(false)}
 *   svgIcon={<Image src="/imgs/logout.svg" alt="Logout" width={242} height={242} />}
 *   title="¿Deseas desconectarte?"
 *   subtitle="Para poder realizar pagos debes crear un PIN de seguridad de 4 dígitos"
 * />
 * 
 * // Ejemplo con botón transparente (delete)
 * <ConfirmDialog
 *   visible={showDeleteDialog}
 *   onHide={() => setShowDeleteDialog(false)}
 *   onConfirm={handleDeleteAccount}
 *   onCancel={() => setShowDeleteDialog(false)}
 *   svgIcon={<Image src="/imgs/delete.svg" alt="Delete" width={242} height={242} />}
 *   title="¿Seguro quieres eliminar tu cuenta?"
 *   subtitle="Esta acción eliminará tu cuenta y todos tus datos. No podrás deshacerlo después."
 *   confirmLabel="Continuar"
 *   confirmButtonType="transparent"
 * />
 * ```
 */
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  onHide,
  onConfirm,
  onCancel,
  svgIcon,
  title,
  subtitle,
  confirmLabel = "Desconectarme",
  cancelLabel = "Cancelar",
  confirmButtonType = 'secondary',
}) => {
  // Aplicar backdrop-filter directamente con JavaScript ya que el CSS compilado no lo incluye
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        // Buscar el mask específico de este dialog
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('ConfirmDialog')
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
  }, [visible]);

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal={true}
      dismissableMask={false}
      closable={false}
      showHeader={false}
      contentClassName={styles.dialogContent}
      className={styles.dialog}
      // Clase para el mask de fondo con efecto blur
      maskClassName={styles.mask}
      // Z-index alto para asegurar que esté por encima de otros elementos
      baseZIndex={10000}
      // Montar el Dialog en body para evitar problemas de apilamiento
      appendTo={typeof window !== 'undefined' ? document.body : undefined}
      // Bloquear scroll del fondo cuando el modal está abierto
      blockScroll={true}
      draggable={false}
      resizable={false}
      position="center"
    >
      <div className={styles.container}>
        {/* SVG Icon */}
        <div className={styles.iconContainer}>
          {svgIcon}
        </div>

        {/* Título */}
        <h2 className="dialogTitle">{title}</h2>

        {/* Subtítulo */}
        <p className="dialogSubtitle2">{subtitle}</p>

        {/* Botones */}
        <div className={styles.buttonContainer}>
          <Button
            label={cancelLabel}
            onClick={onCancel}
            className="p-button-primary"
            aria-label={cancelLabel}
          />
          <Button
            label={confirmLabel}
            onClick={onConfirm}
            className={confirmButtonType === 'transparent' ? 'p-button-transparent' : 'p-button-secondary'}
            aria-label={confirmLabel}
          />
        </div>
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;

