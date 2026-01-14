'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navbar } from '@/components/commons/navbar/Navbar';
import ErrorBoundary from '@/components/commons/Boundary/ErrorBoundary';
import { PasswordRequirements } from '@/app/(auth)/_components/shared/password-requirements/PasswordRequirements';
import { Button } from 'primereact/button';
import { useToast } from '@/contexts/ToastProvider';
import styles from './page.module.scss';
import { Password } from 'primereact/password';
import { logErrorToExternalService } from '@/utils/error-logger';

// Esquema de validación con Zod
const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'La contraseña actual es requerida'),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'La contraseña debe contener al menos una mayúscula, una minúscula y un número'
      ),
    confirmPassword: z.string().min(1, 'Debe confirmar la nueva contraseña'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

const ChangePasswordPage = () => {
  const router = useRouter();
  const { show } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onChange',
  });

  // Observar cambios en las contraseñas para actualizar el estado
  const watchedNewPassword = watch('newPassword');
  const watchedConfirmPassword = watch('confirmPassword');

  const onSubmit = async (data: ChangePasswordFormData) => {
    setIsSubmitting(true);

    try {
      // Simular llamada a API para cambiar contraseña
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mostrar toast de éxito
      show({
        severity: 'success',
        summary: 'Cambios guardados correctamente',
        detail: 'Tus cambios realizados fueron guardados correctamente.',
        life: 5000,
      });

      // Limpiar formulario después del éxito
      reset();

      // Redirigir de vuelta a la página anterior después de un breve delay
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error: unknown) {
      // Mostrar toast de error con información del error
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';

      // Enviar error al endpoint de logging externo (fire-and-forget)
      logErrorToExternalService(
        error,
        'ChangePasswordPage',
        'changePassword',
        'Error al cambiar contraseña del usuario [flat 1]'
      );

      show({
        severity: 'error',
        summary: 'Cambios no guardados',
        detail: `Lo sentimos, encontramos un error inesperado: ${errorMessage}. Por favor reinicia el aplicativo e intente nuevamente.`,
        life: 8000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePassword = () => {
    // Prevenir múltiples envíos
    if (isSubmitting) return;

    // Validación adicional
    if (!isValid) return;

    // Ejecutar submit
    handleSubmit(onSubmit)();
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary manejará el error automáticamente
      }}
    >
      <div className={styles.container}>
        {/* Toast global provisto por ToastProvider */}

        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Cambio de contraseña"
          onBack={() => router.back()}
        />

        <main className="main-container">
          {/* Subtítulo */}
          <div className={styles.subtitle}>Edita tus credenciales de acceso</div>

          {/* Formulario */}
          <form onSubmit={handleSubmit(onSubmit)} className={styles.formContainer}>
            {/* Contraseña actual */}
            <div className={styles.inputGroup}>
              <Controller
                name="currentPassword"
                control={control}
                render={({ field }) => (
                  <Password
                    {...field}
                    id="currentPassword"
                    type="password"
                    className={styles.passwordWrapper}
                    placeholder="Ingrese contraseña actual"
                    spellCheck={false}
                    toggleMask
                    feedback={false}
                    inputClassName={styles.passwordInput}
                    autoComplete="current-password"
                  />
                )}
              />
              {errors.currentPassword && <span className={styles.errorMessage}>{errors.currentPassword.message}</span>}
            </div>

            {/* Nueva contraseña */}
            <div className={styles.inputGroup}>
              <Controller
                name="newPassword"
                control={control}
                render={({ field }) => (
                  <Password
                    {...field}
                    id="newPassword"
                    type="password"
                    className={styles.passwordWrapper}
                    placeholder="Ingrese nueva contraseña"
                    spellCheck={false}
                    toggleMask
                    feedback={false}
                    inputClassName={styles.passwordInput}
                    autoComplete="false"
                  />
                )}
              />
            </div>

            {/* Confirmar nueva contraseña */}
            <div className={styles.inputGroup}>
              <Controller
                name="confirmPassword"
                control={control}
                render={({ field }) => (
                  <Password
                    {...field}
                    id="confirmPassword"
                    type="password"
                    className={styles.passwordWrapper}
                    placeholder="Confirme nueva contraseña"
                    spellCheck={false}
                    toggleMask
                    feedback={false}
                    inputClassName={styles.passwordInput}
                    autoComplete="false"
                  />
                )}
              />
            </div>

            {/* Requisitos de contraseña */}
            <PasswordRequirements
              password={watchedNewPassword}
              confirmPassword={watchedConfirmPassword}
              showConfirmation={true}
              className={styles.passwordRequirements}
            />
          </form>

          {/* Botón de cambiar contraseña */}
          <div className="buttons">
            <Button
              onClick={handleChangePassword}
              className="p-button p-button-primary"
              disabled={!isValid || isSubmitting}
            >
              <span>{isSubmitting ? 'Cambiando...' : 'Cambiar contraseña'}</span>
            </Button>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default ChangePasswordPage;
