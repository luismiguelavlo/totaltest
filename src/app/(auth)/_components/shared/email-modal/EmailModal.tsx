import React, { useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import styles from "./EmailModal.module.scss";

interface EmailModalProps {
  visible: boolean;
  onConfirm: (email: string) => void;
}

const emailSchema = z.object({
  email: z
    .string()
    .min(1, "El correo electrónico es requerido")
    .email("Por favor ingresa un correo electrónico válido"),
});

type EmailFormData = z.infer<typeof emailSchema>;

export const EmailModal: React.FC<EmailModalProps> = ({
  visible,
  onConfirm,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    reset,
  } = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
    },
  });

  const emailValue = watch("email");

  // Limpiar formulario cuando se cierra el modal
  useEffect(() => {
    if (!visible) {
      reset();
    }
  }, [visible, reset]);

  const handleConfirm = (data: EmailFormData) => {
    const emailToSend = data.email.toLowerCase().trim();
    onConfirm(emailToSend);
  };

  // Aplicar backdrop-filter y fondo oscuro directamente con JavaScript
  useEffect(() => {
    if (visible) {
      const applyBlur = () => {
        const allMasks = document.querySelectorAll('.p-dialog-mask');
        const maskElement = Array.from(allMasks).find(mask => 
          mask.className.includes('EmailModal')
        ) as HTMLElement | undefined;
        
        if (maskElement) {
          // Aplicar backdrop-filter directamente con JavaScript
          maskElement.style.setProperty('backdrop-filter', 'blur(10px)', 'important');
          maskElement.style.setProperty('-webkit-backdrop-filter', 'blur(10px)', 'important');
          // Aplicar fondo oscuro
          maskElement.style.setProperty('background', 'rgba(0, 0, 0, 0.5)', 'important');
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
      onHide={() => {}} // Modal no se puede cerrar
      modal
      dismissableMask={false}
      closable={false}
      maskClassName={`${styles.mask} EmailModal`}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      position="center"
      appendTo={typeof globalThis !== 'undefined' && globalThis.window ? document.body : undefined}
      blockScroll={true}
      draggable={false}
      resizable={false}
      showHeader={false}
    >
      <div className={styles.container}>
        {/* Título */}
        <p className={styles.title}>Correo electrónico</p>

        {/* Descripción */}
        <p className={styles.description}>
          Desbloquea todas las funcionalidades de Total App ingresando tu correo electrónico.
        </p>

        {/* Campo de email */}
        <form onSubmit={handleSubmit(handleConfirm)} className={styles.form}>
          <div className={styles.field}>
            <InputText
              placeholder="Correo electrónico"
              keyfilter="email"
              autoComplete="off"
              autoFocus
              {...register("email")}
              className={errors.email ? 'p-invalid' : ''}
            />
            {errors.email && (
              <span className={styles.errorMessage}>{errors.email.message}</span>
            )}
          </div>

          {/* Botón de confirmar */}
          <div className={styles.buttonContainer}>
            <Button
              className="p-button-primary"
              label="Confirmar"
              type="submit"
              disabled={!isValid || !emailValue}
            />
          </div>
        </form>
      </div>
    </Dialog>
  );
};

