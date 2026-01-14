"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { useDeleteAccount } from "@/hooks";
import { DeleteAccountResult } from "@/core/entities/auth.entity";
import { useTokenManager } from "@/utils/tokenManager";
import { logoutLocal } from "@/store/slices/auth.slice";
import { useToast } from "@/contexts/ToastProvider";
import styles from "./page.module.scss";

const DeleteFormPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const toast = useToast();
  const { deleteAccount, loading } = useDeleteAccount();
  const { clearToken } = useTokenManager();
  const [comment, setComment] = useState("");
  const [reasonId, setReasonId] = useState<string | null>(null);

  // Obtener el reasonId de los query params
  useEffect(() => {
    const reasonIdParam = searchParams.get("reasonId");
    if (reasonIdParam) {
      setReasonId(reasonIdParam);
    } else {
      // Si no hay reasonId, redirigir a la página de razones
      toast.show({
        severity: 'warn',
        summary: 'Razón requerida',
        detail: 'Por favor, selecciona una razón de eliminación.',
        life: 3000,
      });
      router.push("/profile/delete");
    }
  }, [searchParams, router, toast]);

  const handleSubmit = async () => {
    if (!reasonId) {
      toast.show({
        severity: 'error',
        summary: 'Error',
        detail: 'No se encontró la razón de eliminación. Por favor, intenta de nuevo.',
        life: 5000,
      });
      return;
    }

    try {
      // Validar que el comentario no exceda 1000 caracteres
      if (comment && comment.length > 1000) {
        toast.show({
          severity: 'error',
          summary: 'Error de validación',
          detail: 'El comentario no puede exceder 1000 caracteres.',
          life: 5000,
        });
        return;
      }

      // Llamar al endpoint de eliminación de cuenta
      const result = await deleteAccount({
        reasonId,
        ...(comment.trim() && { comment: comment.trim() }),
      }) as DeleteAccountResult;
      
      // Limpiar tokens locales
      clearToken();
      
      // Limpiar estado de Redux
      dispatch(logoutLocal());
      
      // Mostrar toast de éxito
      toast.show({
        severity: 'success',
        summary: 'Cuenta eliminada',
        detail: result?.message ?? 'Tu cuenta ha sido eliminada exitosamente.',
        life: 5000,
      });
      
      // Redirigir a la página principal después de un breve delay
      setTimeout(() => {
        router.push("/");
      }, 1500);
    } catch (error: unknown) {
      // Mostrar toast de error
      toast.show({
        severity: 'error',
        summary: 'Error al eliminar cuenta',
        detail: (error instanceof Error ? error.message : 'No se pudo eliminar la cuenta. Por favor, intenta de nuevo.'),
        life: 5000,
      });
    }
  };

  return (
    <ErrorBoundary>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Motivos de retiro"
          onBack={() => router.back()}
        />

        <main className="main-container">
        <p className="subtitle2">
        Por último, ¿te gustaría dejar un comentario o sugerencia?
            </p>
            <div className={styles.textAreaContainer}>
              <InputTextarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comentarios o sugerencias"
                className={styles.textArea}
                rows={8}
                autoResize
                maxLength={1000}
              />
              {comment.length > 0 && (
                <span className={styles.charCount}>
                  {comment.length} / 1000 caracteres
                </span>
              )}
            </div>
        
          <div className="buttons">
            <Button
              label={loading ? "Eliminando cuenta..." : "Eliminar cuenta"}
              onClick={handleSubmit}
              className="p-button-primary"
              disabled={loading}
              loading={loading}
            />
          </div>
        </main>
    
    </ErrorBoundary>
  );
};

export default DeleteFormPage;


