"use client";
import React, { useEffect, useRef, useCallback } from "react";
import { Button } from "primereact/button";
import confetti from "canvas-confetti";
import { useRouter } from "next/navigation";
import { clearPaymentCalendarCache } from "@/utils/entitiesCache";
import { refreshMunicipalValidities, type PaidVehicleInfo } from "@/helpers/refresh-municipal-validities.helper";
import styles from "./styles.module.scss";

export default function ConfirmationPaymentPage() {
  const router = useRouter();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Función para generar un número aleatorio en un rango
  // SEGURIDAD: Math.random() es seguro aquí porque solo se usa para efectos visuales (confeti),
  // no para propósitos criptográficos, tokens, IDs o cualquier dato sensible.
  const randomInRange = (min: number, max: number) => {
    // NOSONAR: Math.random() es adecuado para efectos visuales, no requiere criptografía segura
    return Math.random() * (max - min) + min; // NOSONAR
  };

  const handleGoHome = useCallback(() => {
    router.push("/general");
  }, [router]);

  // Función para disparar el confeti
  const triggerConfetti = useCallback(() => {
    const duration = 5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    intervalRef.current = setInterval(function () {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        return;
      }

      const particleCount = 50 * (timeLeft / duration);
      // since particles fall down, start a bit higher than random
      // SEGURIDAD: Math.random() es seguro aquí porque solo se usa para posicionar partículas de confeti
      // (efectos visuales), no para propósitos criptográficos o de seguridad.
      confetti({
        ...defaults,
        particleCount,
        // NOSONAR: Math.random() es adecuado para efectos visuales, no requiere criptografía segura
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }, // NOSONAR
      });
      confetti({
        ...defaults,
        particleCount,
        // NOSONAR: Math.random() es adecuado para efectos visuales, no requiere criptografía segura
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }, // NOSONAR
      });
    }, 250);
  }, []);

  // Disparar el confeti cuando el componente se monte
  useEffect(() => {
    triggerConfetti();

    // ✨ Invalidar cache de payment-calendar porque se realizó un pago exitoso
    // Los recordatorios pagados deben desaparecer del calendario
    clearPaymentCalendarCache();

    // ✨ Refrescar valididades municipales después del pago exitoso
    // Esto consulta la API de tránsito para actualizar el estado (Paz y Salvo si se pagó)
    const refreshValidities = async () => {
      try {
        const paidVehiclesStr = sessionStorage.getItem('paidVehicles');
        if (paidVehiclesStr) {
          const paidVehicles: PaidVehicleInfo[] = JSON.parse(paidVehiclesStr);
          
          // Refrescar valididades en segundo plano (no bloquear la UI)
          refreshMunicipalValidities(paidVehicles).catch((error) => {
            // Error al refrescar valididades
          });

          // Limpiar sessionStorage después de usar
          sessionStorage.removeItem('paidVehicles');
        }
      } catch {
        // Error al procesar vehículos pagados
      }
    };

    refreshValidities();

    // Cleanup del interval al desmontar
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [triggerConfetti]);
  return (
    <section className={styles.container}>
      <div className={styles.content}>
        <img src="/imgs/payment-success.svg" alt="Success Payment" />
        <h2>¡Hemos recibido tu pago!</h2>
        <p>
          Enviamos a tu correo todos los documentos, declaraciones y detalles de
          pago.
        </p>
      </div>
      <Button
        label="Salir al inicio"
        className={`${styles.buttonCustom} p-button-secondary`}
        // También puedes disparar el confeti al hacer clic en el botón si lo deseas
        onClick={handleGoHome}
      />
    </section>
  );
}
