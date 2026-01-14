"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "../../../components/commons/navbar/Navbar";
import { TurnConfirmation } from "./_components/turn-confirmation/TurnConfirmation";
import styles from "./page.module.scss";

const TurnConfirmationPage = () => {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <div className={styles.page}>
      <Navbar 
        title="Solicitud de turno"
        showButtonBack={true}
        onBack={handleBack}
        showButtonRight={false}
        showMenu={false}
        showShoppingCart={false}
        showCalendar={false}
        showInfo={false}
        showRefresh={false}
      />
      <div className={styles.content}>
        <TurnConfirmation />
      </div>
    </div>
  );
};

export default TurnConfirmationPage;
