"use client";
import React, { useState, useEffect } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { useRouter } from "next/navigation";

import { ResetWrapper } from "../_components/reset_password/reset-wrapper/ResetWrapper";
import {
  EmailConfirmation,
  EmailVerification,
  NewPassword,
  ConfirmDialog,
} from "../_components";
import { useValidation } from "../_components/validation-context/ValidationContext";

export default function Page() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isCurrentStepValid, setIsCurrentStepValid] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const router = useRouter();
  const { getStepValid, version } = useValidation();

  // Verificar validación del paso actual usando ValidationContext
  useEffect(() => {
    const map = ["emailConfirmation", "emailVerification", "newPassword"] as const;
    const key = map[activeIndex];
    setIsCurrentStepValid(getStepValid(key));
  }, [activeIndex, getStepValid, version]);

  const handleButtonClick = () => {
    if (isCurrentStepValid) {
      setActiveIndex(activeIndex + 1);
    }
  };

  // Handler para el botón de atrás
  const handleBack = () => {
    if (activeIndex === 2) {
      // Estamos en NewPassword - MOSTRAR CONFIRMDIALOG
      setShowConfirmDialog(true);
    } else if (activeIndex > 0) {
      // Otros pasos - retroceder normalmente
      setActiveIndex(activeIndex - 1);
    } else {
      // Primer paso - salir de la app
      router.back();
    }
  };

  // Handler para el ConfirmDialog
  const handleConfirmDialogAccept = () => {
    // "Cancelar Restablecimiento" - ir al paso anterior
    router.push("/login");
    setShowConfirmDialog(false);
  };

  const handleConfirmDialogReject = () => {
    // "Volver" - mantener en el paso actual
    setShowConfirmDialog(false);
  };

  return (
   <> 
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Recuperación de contraseña"
        onBack={handleBack}
      />
      
      <main className={`main-container`}>
        <ResetWrapper
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          handleButtonClick={handleButtonClick}
          isCurrentStepValid={isCurrentStepValid}
        >
          {activeIndex === 0 && <EmailConfirmation />}
          {activeIndex === 1 && <EmailVerification />}
          {activeIndex === 2 && <NewPassword />}
        </ResetWrapper>
      </main>

      {/* ConfirmDialog para retroceder del paso 2 */}
      <ConfirmDialog
        visible={showConfirmDialog}
        onAccept={handleConfirmDialogAccept}
        onReject={handleConfirmDialogReject}
      />
    </>
  );
}
