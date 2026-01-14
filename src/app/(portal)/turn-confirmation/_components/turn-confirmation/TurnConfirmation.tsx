import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "primereact/button";
import styles from "./TurnConfirmation.module.scss";

export const TurnConfirmation: React.FC = () => {
  const router = useRouter();

  const handleGoHome = () => {
    router.push("/general");
  };

  return (
    <div className={styles.card}>
      <h2 className={styles.title}>
        Por favor, diríjase a
      </h2>
      
      <h1 className={styles.roomNumber}>
        SALA 8A
      </h1>
      
      <p className={styles.reason}>
        Motivo de atención: Asesoría
      </p>
      
      <div className={styles.illustration}>
        <Image 
          src="/imgs/ChatGPT Image 23 jul 2025, 11_07_39 a.m. 1.png"
          alt="Agente de servicio"
          width={242}
          height={242}
          className={styles.agentImage}
          priority
        />
      </div>

      <Button
        className={styles.homeButton}
        label="Volver al inicio"
        onClick={handleGoHome}
      />
    </div>
  );
};
