"use client";
import styles from "./page.module.scss";
import React, { useState, useTransition, useEffect } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import {
  PersonalInformation,
  Location,
  CodeVerification,
} from "../_components";
import { RegistrationWrapper } from "../_components/register/registration-wrapper/RegistrationWrapper";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { clear } from "@/store/registration/registrationSlice";
import { getDepartmentsAction } from "@/actions/location/get-departments.action";

export default function RegisterPage() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  // ✅ OPTIMIZADO: useTransition para marcar cambios de paso como no urgentes
  // Esto permite que React priorice otras actualizaciones más importantes
  const [, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  
  // Detectar si viene de registro con red social
  const isSocialMode = searchParams.get('mode') === 'social';
  const provider = searchParams.get('provider') ?? 'red social';

  // Configuración de pasos según el modo
  const TOTAL_STEPS = isSocialMode ? 2 : 3; // Social: 2 pasos, Normal: 3 pasos

  // ✅ OPTIMIZADO: Prefetching inteligente - Precargar datos del siguiente paso
  useEffect(() => {
    // Precargar departamentos cuando estamos en el paso 0 (PersonalInformation)
    // Esto asegura que los datos estén listos cuando el usuario llegue al paso 1 (Location)
    // El cache de React (cache() en getDepartmentsAction) evitará llamadas duplicadas
    if (activeIndex === 0) {
      // Precargar departamentos en background (no bloquea la UI)
      // Si falla, el componente Location los manejará cuando se monte
      getDepartmentsAction().catch(() => {
        // Silenciar errores de prefetch - el componente Location los manejará cuando se monte
        // No es crítico si falla aquí, el hook useLocation reintentará
      });
    }
    // Nota: Los municipios se cargan automáticamente cuando el usuario selecciona un departamento
    // en el componente Location, por lo que no necesitamos prefetch para ellos
  }, [activeIndex]);

  // ✅ OPTIMIZADO: Prefetch inicial al montar el componente
  // Precargar departamentos inmediatamente cuando se carga la página
  useEffect(() => {
    // Precargar departamentos en background al montar (solo una vez)
    getDepartmentsAction().catch(() => {
      // Silenciar errores de prefetch - el componente Location los manejará cuando se monte
    });
  }, []); // Solo ejecutar una vez al montar

  const handleButtonClick = () => {
    if (activeIndex < TOTAL_STEPS - 1) {
      // ✅ OPTIMIZADO: Envolver cambio de paso en startTransition
      // Esto marca la actualización como no urgente, mejorando la percepción de rendimiento
      startTransition(() => {
        setActiveIndex(activeIndex + 1);
      });
    } else {
      // Al completar el último paso, redirigir a la página principal con parámetro para mostrar dialog
      router.push('/general?from=register');
    }
  };

  // Handler para el botón de atrás
  const handleBack = () => {
    if (activeIndex > 0) {
      // ✅ OPTIMIZADO: Envolver cambio de paso en startTransition
      startTransition(() => {
        setActiveIndex(activeIndex - 1);
      });
    } else {
      // Si estamos en el primer paso, limpiar el store y regresar
      dispatch(clear());
      router.back();
    }
  };

  // Renderizar contenido según el modo
  // ✅ OPTIMIZADO: Pre-renderizar todos los componentes para navegación instantánea
  // Los componentes se ocultan/muestran con CSS en lugar de montar/desmontar
  const renderContent = () => {
    if (isSocialMode) {
      // Modo social: solo PersonalInformation y Location
      return (
        <RegistrationWrapper
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          handleButtonClick={handleButtonClick}
          mode="social"
          provider={provider}
          totalSteps={2}
        >
          <PersonalInformation />
          <Location />
        </RegistrationWrapper>
      );
    } else {
      // Modo normal: PersonalInformation, Location, CodeVerification
      return (
        <RegistrationWrapper
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          handleButtonClick={handleButtonClick}
          mode="normal"
          totalSteps={3}
        >
          <PersonalInformation />
          <Location />
          <CodeVerification />
        </RegistrationWrapper>
      );
    }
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
        title={"Registro"}
        onBack={handleBack}
      />
      <main className={styles.main}>
        {renderContent()}
      </main>
    </>
  );
}
