"use client";
import React from "react";
import { Button } from "primereact/button";
import styles from "./styles.module.scss";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();

 const handleGoHome = () => {
  router.push("/general");
 };

  return (
    <section className={styles.container}>
      <div className={styles.content}>
        <img src="/imgs/pending-payment.svg" alt="Pending Payment" />
        <h2>Transacción pendiente de pago</h2>
        <p>Estamos esperando la confirmación de tu pago.</p>
      </div>
      
      <Button
        label="Salir al inicio"
        className={`${styles.buttonCustom} p-button-secondary`}
        onClick={handleGoHome}
      />
    </section>
  );
}
