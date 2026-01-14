"use client";

import React, { useState, useRef } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { AppointmentWrapper } from "./_components/appointment-wrapper/AppointmentWrapper";
import { InformationStep } from "./_components/steps/information-step/InformationStep";
import { SelectionStep, SelectionStepRef } from "./_components/steps/selection-step/SelectionStep";
import { ConfirmationStep } from "./_components/steps/confirmation-step/ConfirmationStep";
import { useRouter } from "next/navigation";
import styles from "./page.module.scss";

const RequestAppointmentPage: React.FC = () => {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [selectionStepValid, setSelectionStepValid] = useState<boolean>(false);
  const selectionStepRef = useRef<SelectionStepRef>(null);

  const handleButtonClick = () => {
    // Si estamos en el paso de selección (índice 1), usar la validación del SelectionStep
    if (activeIndex === 1) {
      if (selectionStepRef.current) {
        selectionStepRef.current.handleButtonClick();
      }
    } else {
      // Para otros pasos, avanzar normalmente
      setActiveIndex(activeIndex + 1);
    }
  };

  const handleBack = () => {
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    } else {
      router.back();
    }
  };

  const handleContinue = () => {
   
    setActiveIndex(activeIndex + 1);
  };

  const renderStepContent = () => {
    switch (activeIndex) {
      case 0:
        return <InformationStep />;
      case 1:
        return <SelectionStep ref={selectionStepRef} onContinue={handleContinue} onValidationChange={setSelectionStepValid} />;
      case 2:
        return <ConfirmationStep />;
      default:
        return null;
    }
  };

  return (
    <div className={styles.page}>
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Solicitud de turno"
        onBack={handleBack}
      />

      <div className={styles.content}>
        <AppointmentWrapper
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          handleButtonClick={handleButtonClick}
          onBack={handleBack}
          isValid={activeIndex === 1 ? selectionStepValid : true}
        >
          {renderStepContent()}
        </AppointmentWrapper>
      </div>
    </div>
  );
};

export default RequestAppointmentPage;
