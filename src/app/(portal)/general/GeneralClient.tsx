"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import Tavbar from "../_components/tavbar/Tavbar";
import NavigationButtons from "../_components/navigation-buttons/NavigationButtons";
import { ValidityCalendar } from "./components/validity-calendar";
import { VehiclesRegistrationDialog } from "./components/VehiclesRegistrationDialog";
import TramitesSection from "./sections/TramitesSection/TramitesSection";
import VehiclesSection from "./sections/VehiclesSection/VehiclesSection";
import PropertiesSection from "./sections/PropertiesSection/PropertiesSection";
import { ActiveSection } from "@/types/validity.types";
import { useAuth, useUserProfile } from "@/hooks";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import { Department } from "@/core/entities/location.entity";
import { useVehiclesRegistration, useValiditiesPreload } from "./hooks";
import styles from "./GeneralClient.module.scss";

interface GeneralClientProps {
  /** Departamentos pre-cargados desde el servidor */
  initialDepartments?: Department[];
}

/**
 * Componente cliente principal para la página General.
 * Orquesta la navegación entre secciones y los flujos de vehículos.
 */
const GeneralClient = ({ initialDepartments = [] }: GeneralClientProps) => {
  const searchParams = useSearchParams();
  const { authState, isAuthenticated, isGuestMode: isGuestModeFromAuth, user, isLoading } = useAuth();
  const { fetchProfile: fetchUserProfile } = useUserProfile();
  
  // Verificar modo invitado desde URL como respaldo (más confiable al inicio)
  const isGuestModeFromUrl = searchParams.get('mode') === 'guest';
  // Usar ambos métodos: si cualquiera indica modo invitado, usar modo invitado
  const isGuestMode = isGuestModeFromAuth || isGuestModeFromUrl;

  // Estado local
  const [showCalendar, setShowCalendar] = useState(false);
  const [shouldOpenVehicleSheet, setShouldOpenVehicleSheet] = useState(false);
  const [shouldOpenPropertySheet, setShouldOpenPropertySheet] = useState(false);

  // Clave para sessionStorage (siguiendo patrón del proyecto)
  const ACTIVE_SECTION_STORAGE_KEY = "general.activeSection";

  // Determinar sección activa inicial: sessionStorage > URL > default
  const searchParamsSection = searchParams.get("section");
  
  // Leer de sessionStorage si está disponible (solo en cliente)
  const savedSection = typeof window !== "undefined" 
    ? sessionStorage.getItem(ACTIVE_SECTION_STORAGE_KEY)
    : null;
  
  const initialSection: ActiveSection = (() => {
    // Prioridad: sessionStorage > URL > default
    if (savedSection === "vehicles" || savedSection === "properties" || savedSection === "tramites") {
      return savedSection as ActiveSection;
    }
    if (
      searchParamsSection === "vehicles" ||
      searchParamsSection === "properties" ||
      searchParamsSection === "tramites"
    ) {
      return searchParamsSection as ActiveSection;
    }
    return "tramites";
  })();

  const [activeSection, setActiveSection] = useState<ActiveSection>(initialSection);

  // ✅ Persistir sección activa en sessionStorage cuando cambie
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, activeSection);
      } catch (error) {
        // sessionStorage puede fallar en modo incógnito o si está lleno
        // Continuar sin error, la funcionalidad seguirá funcionando
        logger.warn("Error al guardar sección activa en sessionStorage", {
          component: "GeneralClient",
          action: "persist-active-section",
          activeSection,
          error: error instanceof Error ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          } : error,
        });
      }
    }
  }, [activeSection]);

  // Hook para flujo de registro de vehículos
  const {
    vehicles,
    showVehiclesDialog,
    handleConfirmVehicles,
    handleConfirmAndAddOthers,
    handleCancelVehicles,
  } = useVehiclesRegistration({
    initialDepartments,
    isGuestMode,
    isLoading,
    onNavigateToVehiclesSection: () => {
      setActiveSection("vehicles");
    },
    onNavigateToVehiclesSectionAndOpenCreate: () => {
      setActiveSection("vehicles");
      setShouldOpenVehicleSheet(true);
    },
  });


  // Hook para precarga de valididades
  useValiditiesPreload({
    isGuestMode,
    isAuthenticated,
  });

  // ✅ OPTIMIZADO: Cargar perfil del usuario con refs para evitar dependencias innecesarias
  const hasFetchedProfileRef = useRef(false);
  const fetchUserProfileRef = useRef(fetchUserProfile);
  const prevAuthStateRef = useRef<string | null>(null);
  const isGuestModeRef = useRef(isGuestMode);
  const isAuthenticatedRef = useRef(isAuthenticated);
  
  // Actualizar refs cuando cambien los valores (sin disparar efectos)
  useEffect(() => {
    fetchUserProfileRef.current = fetchUserProfile;
    isGuestModeRef.current = isGuestMode;
    isAuthenticatedRef.current = isAuthenticated;
  }, [fetchUserProfile, isGuestMode, isAuthenticated]);

  // ✅ OPTIMIZADO: Efecto simplificado - solo depende de authState
  useEffect(() => {
    const isAuthStateTransition = prevAuthStateRef.current === 'loading' && authState === 'authenticated';
    prevAuthStateRef.current = authState;

    // Usar refs en lugar de valores directos para evitar dependencias
    if (
      isGuestModeRef.current || 
      !isAuthenticatedRef.current || 
      authState === "loading" || 
      hasFetchedProfileRef.current || 
      !isAuthStateTransition
    ) {
      return;
    }
    
    const startTime = performance.now();
    hasFetchedProfileRef.current = true;
    fetchUserProfileRef.current()
      .then(() => {
        const endTime = performance.now();
        const _profileLoadTime = endTime - startTime;
      })
      .catch(() => {
        hasFetchedProfileRef.current = false;
        const endTime = performance.now();
        const _profileErrorTime = endTime - startTime;
      });
  }, [authState]); // Solo depende de authState

  // Extraer primer nombre del usuario
  const firstName = useMemo(() => {
    const fullName = user?.fullName;
    if (!fullName || fullName.trim().length === 0) return "Usuario";
    return fullName.trim().split(/\s+/)[0] ?? "Usuario";
  }, [user?.fullName]);

  // ✅ OPTIMIZADO: Handlers memoizados para evitar recreaciones innecesarias
  const handleNavigationClick = useCallback((buttonId: string) => {
    if (buttonId === "tramites" || buttonId === "vehicles" || buttonId === "properties") {
      setActiveSection(buttonId as ActiveSection);
    }
  }, []);

  const handleRequestCreateVehicle = useCallback(() => {
    setActiveSection("vehicles");
    setShouldOpenVehicleSheet(true);
  }, []);

  const handleRequestCreateProperty = useCallback(() => {
    setActiveSection("properties");
    setShouldOpenPropertySheet(true);
  }, []);

  const handleAddVehicle = useCallback(() => {
    // Handler vacío memoizado para evitar recreaciones
  }, []);

  const handleAddProperty = useCallback(() => {
    // Handler vacío memoizado para evitar recreaciones
  }, []);

  const handleCalendarClick = useCallback(() => {
    setShowCalendar(true);
  }, []);

  const handleCloseCalendar = useCallback(() => {
    setShowCalendar(false);
  }, []);

  // Vista del calendario
  if (showCalendar) {
    return (
      <ErrorBoundary
        fallback={
          <div style={{ padding: "20px", textAlign: "center" }}>
            <h2>Error al cargar el calendario de vigencias</h2>
            <p>Por favor, intenta de nuevo más tarde.</p>
            <button onClick={handleCloseCalendar}>Cerrar</button>
          </div>
        }
      >
        <ValidityCalendar onClose={handleCloseCalendar} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en GeneralClient", error, {
          component: "GeneralClient",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <>
        <Navbar
          showTitle={true}
          showButtonBack={false}
          showButtonRight={false}
          showMenu={false}
          showCalendar={!isGuestMode}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title={isGuestMode ? "Bienvenido a Total!" : `Bienvenido ${firstName}`}
          onCalendarClick={handleCalendarClick}
        />

        <main className="main-container-tavbar">
          {!isGuestMode && (
            <NavigationButtons
              selected={activeSection}
              onSelect={handleNavigationClick}
            />
          )}
          {/* Secciones sin lazy loading ni Suspense, render directo por sección */}
          {isGuestMode ? (
            <TramitesSection />
          ) : (
            <div className={styles.sectionsContainer}>
              <section
                hidden={activeSection !== "tramites"}
                aria-hidden={activeSection !== "tramites"}
              >
                <TramitesSection
                  onRequestCreateVehicle={handleRequestCreateVehicle}
                  onRequestCreateProperty={handleRequestCreateProperty}
                />
              </section>
              <section
                hidden={activeSection !== "vehicles"}
                aria-hidden={activeSection !== "vehicles"}
              >
                <VehiclesSection
                  onAddVehicle={handleAddVehicle}
                  openCreateSheet={shouldOpenVehicleSheet}
                  onCreateSheetHandled={() => setShouldOpenVehicleSheet(false)}
                />
              </section>
              <section
                hidden={activeSection !== "properties"}
                aria-hidden={activeSection !== "properties"}
              >
                <PropertiesSection
                  onAddProperty={handleAddProperty}
                  openCreateSheet={shouldOpenPropertySheet}
                  onCreateSheetHandled={() => setShouldOpenPropertySheet(false)}
                />
              </section>
            </div>
          )}
        </main>

        <Tavbar />

        {/* Dialog de vehículos asociados post-registro */}
        {vehicles && (
          <VehiclesRegistrationDialog
            visible={showVehiclesDialog}
            vehicles={vehicles.vehiculos}
            loading={false}
            onConfirm={handleConfirmVehicles}
            onConfirmAndAddOthers={handleConfirmAndAddOthers}
            onCancel={handleCancelVehicles}
          />
        )}
      </>
    </ErrorBoundary>
  );
};

export default GeneralClient;
