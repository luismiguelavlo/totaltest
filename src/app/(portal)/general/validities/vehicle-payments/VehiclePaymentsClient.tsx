"use client";

import React, { useMemo, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import styles from "./page.module.scss";
import AddEntitySheet from "@/app/(portal)/general/components/AddEntitySheet/AddEntitySheet";
import { PayActions } from "@/app/(portal)/general/components/PayActions";
import ConfirmOwnerDialog from "@/app/(portal)/general/components/AddEntitySheet/components/ConfirmOwnerDialog/ConfirmOwnerDialog";
import NoMatchesDialog from "./components/NoMatchesDialog";
import {
  buildValidityCacheKey,
  getCachedValidity,
  getPendingRequest,
} from "@/utils/validityCache";
import { getEphemeralDebtKey, getCachedValidityEntry } from "@/helpers/vehiclePayments.utils";
import {
  saveEphemeralVehiclesData,
  loadEphemeralVehiclesData,
  clearEphemeralVehiclesData,
  hasEphemeralVehiclesData,
} from "@/utils/ephemeralVehiclesStorage";

// Hooks y componentes refactorizados
import {
  useVehicles,
  useUserVehiclesWithDebts,
  useCreateVehiclesBulk,
  useVehicleDebts,
  useEphemeralVehicles,
  usePaymentSelection,
} from "@/hooks";
import { PlateInputSection, VehiclePaymentsList } from "./components";

// ============================================================================
// COMPONENT
// ============================================================================

const VehiclePaymentsClient: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { vehicles } = useVehicles();
  const { userVehiclesWithDebts } = useUserVehiclesWithDebts();
  const { loading: isCreatingVehicles } = useCreateVehiclesBulk();

  // Detectar modo invitado
  const isGuestMode = searchParams.get("mode") === "guest";

  // Ref para rastrear vehículos cargados
  const hasLoadedRef = useRef<Set<string>>(new Set());

  // ✨ Ref para mantener la placa del vehículo que se está creando
  // Esto permite detectar el vehículo después de que se cree, incluso si currentPlate se limpia
  const creatingPlateRef = useRef<string | null>(null);

  // Hook para carga de deudas
  const { loadingVehicles, ephemeralDebts, setEphemeralDebts } = useVehicleDebts({
    vehicles,
    ephemeralVehicles: [],
  });

  // Hook para vehículos efímeros
  const {
    ephemeralVehicles,
    setEphemeralVehicles,
    plateInput,
    municipality,
    isLoadingVehicleInfo,
    showConfirmDialog,
    showNoMatchesDialog,
    ownerDocumentSuffix,
    currentPlate,
    setSaveToGarage,
    municipalitiesMap,
    handlePlateInputChange,
    handleMunicipalityChange,
    handleAddPlateClick,
    handleConfirmOwner,
    handleCancelConfirm,
    handleCloseNoMatches,
  } = useEphemeralVehicles({
    vehicles,
    userVehiclesWithDebts,
    ephemeralDebts,
    setEphemeralDebts,
  });

  // ✨ Estado local para vehículos guardados ocultos temporalmente (eliminación local)
  // Se resetea al recargar la página
  const [hiddenSavedVehicles, setHiddenSavedVehicles] = React.useState<Set<string>>(new Set());

  // ✨ Estado para rastrear vehículos guardados recién creados en esta sesión
  // Estos vehículos se mostrarán aunque estén "Paz y Salvo"
  const [newlyCreatedSavedVehicles, setNewlyCreatedSavedVehicles] = React.useState<Set<string>>(new Set());

  // ✨ Estado para rastrear el vehículo que se está creando (para mostrar skeleton)
  // Formato: { plate: string, department?: string, isEphemeral: boolean }
  const [creatingVehicle, setCreatingVehicle] = React.useState<{
    plate: string;
    department?: string;
    isEphemeral: boolean;
  } | null>(null);

  // Vehículos pagables (guardados + efímeros)
  const payableVehicles = useMemo(
    () => {
      const combined = [...vehicles, ...ephemeralVehicles];
      return combined;
    },
    [vehicles, ephemeralVehicles]
  );

  // Helper: Verificar si hay caché para un vehículo
  const checkVehicleCache = useCallback(
    (
      isEphemeral: boolean,
      cacheKey: string | null,
      plate: string,
      department: string | undefined,
      ephemeralDebtsMap: Map<string, any>
    ): boolean => {
      if (!cacheKey) {
        return false;
      }

      if (isEphemeral) {
        const ephemeralKey = getEphemeralDebtKey(plate, department ?? "");
        return ephemeralDebtsMap.has(ephemeralKey);
      }

      return getCachedValidity(cacheKey) !== null;
    },
    []
  );

  // Helper: Verificar si un vehículo tiene deudas
  const vehicleHasDebts = useCallback(
    (veh: typeof vehicles[0] | typeof ephemeralVehicles[0]): boolean => {
      const isEphemeral = veh.id?.startsWith("ephemeral-");
      const cacheKey = buildValidityCacheKey({
        plate: veh.plate,
        department: veh.meta?.department,
        title: "Tran. Municipal",
      });

      if (!cacheKey) return false;

      const cachedValidityEntry = getCachedValidityEntry(
        veh.plate,
        veh.meta?.department,
        "Tran. Municipal",
        { ephemeralDebts, isEphemeral }
      );

      return cachedValidityEntry?.hasDebts ?? false;
    },
    [ephemeralDebts]
  );

  // ✨ Filtrar vehículos "Paz y Salvo" (hasDebts === false) y vehículos ocultos localmente
  // REGLAS:
  // 1. SIEMPRE mostrar vehículos efímeros (aunque sean "Paz y Salvo")
  // 2. Filtrar guardados "Paz y Salvo" inicialmente
  // 3. Mostrar guardados con deudas
  // 4. Ocultar guardados que fueron eliminados localmente (botón X)
  const filteredPayableVehicles = useMemo(() => {
    const filtered = payableVehicles.filter((veh) => {
      const vehicleKey = `${veh.plate}-${veh.meta?.department}`;
      const isEphemeral = veh.id?.startsWith("ephemeral-");
      
      // ✅ REGLA 1: SIEMPRE mostrar vehículos efímeros (nuevos agregados, aunque sean "Paz y Salvo")
      if (isEphemeral) {
        return true;
      }

      // ✅ REGLA 4: Ocultar guardados que fueron eliminados localmente (botón X)
      if (hiddenSavedVehicles.has(vehicleKey)) {
        return false;
      }

      // ✅ REGLA 5: SIEMPRE mostrar guardados recién creados en esta sesión (aunque estén "Paz y Salvo")
      if (newlyCreatedSavedVehicles.has(vehicleKey)) {
        return true;
      }

      // ✅ REGLA 2: Para vehículos guardados, verificar estado de carga y deudas
      const isLoadingLocally = loadingVehicles.has(vehicleKey);
      const cacheKey = buildValidityCacheKey({
        plate: veh.plate,
        department: veh.meta?.department,
        title: "Tran. Municipal",
      });
      const hasPendingRequest = cacheKey ? getPendingRequest(cacheKey) !== null : false;
      const hasTranMunicipal = (veh.validities ?? []).some(
        (v: { title: string }) => v.title === "Tran. Municipal"
      );

      const hasCache = checkVehicleCache(
        false, // No es efímero
        cacheKey,
        veh.plate,
        veh.meta?.department,
        ephemeralDebts
      );

      const isVehicleLoading =
        isLoadingLocally || hasPendingRequest || (hasTranMunicipal && !hasCache);

      // Si está cargando, mantenerlo (se mostrará skeleton)
      if (isVehicleLoading) {
        return true;
      }

      // Si no tiene "Tran. Municipal", ocultarlo
      if (!hasTranMunicipal) {
        return false;
      }

      // Si no tiene cache, no mostrarlo (ya terminó de cargar y no tiene deuda)
      if (!hasCache) {
        return false;
      }

      // ✅ REGLA 3: Filtrar guardados "Paz y Salvo" (hasDebts === false)
      // Solo mostrar guardados si tienen deudas
      const hasDebts = vehicleHasDebts(veh);
      return hasDebts;
    });
    
    return filtered;
  }, [
    payableVehicles,
    loadingVehicles,
    ephemeralDebts,
    vehicleHasDebts,
    checkVehicleCache,
    hiddenSavedVehicles,
    newlyCreatedSavedVehicles,
  ]);


  // Hook para selección de pagos (usar filteredPayableVehicles para mantener consistencia)
  const { selected, setSelected, toggleSelect, selectedItems } = usePaymentSelection({
    payableVehicles: filteredPayableVehicles,
    ephemeralDebts,
  });

  // ✨ Restaurar vehículos efímeros al volver desde payment-method (SOLO modo invitado)
  React.useEffect(() => {
    // Solo restaurar en modo invitado
    if (!isGuestMode) return;

    // Solo ejecutar en el cliente
    if (globalThis.window === undefined) return;

    // Verificar si hay datos guardados en sessionStorage
    // Esta es la señal de que el usuario navegó a payment-method y ahora está retrocediendo
    if (!hasEphemeralVehiclesData()) return;

    // Cargar datos guardados
    const savedData = loadEphemeralVehiclesData();
    if (!savedData) return;

    // Restaurar vehículos efímeros
    if (savedData.ephemeralVehicles.length > 0) {
      setEphemeralVehicles(savedData.ephemeralVehicles);
    }

    // Restaurar deudas efímeras (Array → Map)
    if (savedData.ephemeralDebts.length > 0) {
      setEphemeralDebts(new Map(savedData.ephemeralDebts));
    }

    // Restaurar estados auxiliares (Array → Set)
    if (savedData.hiddenSavedVehicles.length > 0) {
      setHiddenSavedVehicles(new Set(savedData.hiddenSavedVehicles));
    }

    if (savedData.newlyCreatedSavedVehicles.length > 0) {
      setNewlyCreatedSavedVehicles(new Set(savedData.newlyCreatedSavedVehicles));
    }

    // Limpiar sessionStorage después de restaurar
    clearEphemeralVehiclesData();
  }, [isGuestMode, setEphemeralVehicles, setEphemeralDebts]);

  // Estado para AddEntitySheet
  const [openSheet, setOpenSheet] = React.useState(false);

  // Calcular vehículos que están cargando para el modal
  // Usar filteredPayableVehicles para mantener consistencia con la lista mostrada
  const loadingVehiclesList = useMemo(() => {
    const loading: Array<{ plate: string; department: string }> = [];

    filteredPayableVehicles.forEach((veh) => {
      const vehicleKey = `${veh.plate}-${veh.meta?.department}`;
      const isLoadingLocally = loadingVehicles.has(vehicleKey);
      const cacheKey = buildValidityCacheKey({
        plate: veh.plate,
        department: veh.meta?.department,
        title: "Tran. Municipal",
      });
      const hasPendingRequest = cacheKey ? getPendingRequest(cacheKey) !== null : false;
      const hasTranMunicipal = (veh.validities ?? []).some(
        (v: { title: string }) => v.title === "Tran. Municipal"
      );

      const isEphemeral = veh.id?.startsWith("ephemeral-");
      const hasCache = checkVehicleCache(
        isEphemeral,
        cacheKey,
        veh.plate,
        veh.meta?.department,
        ephemeralDebts
      );

      const isVehicleLoading =
        isLoadingLocally || hasPendingRequest || (hasTranMunicipal && !hasCache);

      if (isVehicleLoading && veh.plate && veh.meta?.department) {
        loading.push({
          plate: veh.plate,
          department: veh.meta.department,
        });
      }
    });

    return loading;
  }, [filteredPayableVehicles, loadingVehicles, ephemeralDebts]);

  // Handlers de navegación
  const handleBack = () => {
    const guestParam = isGuestMode ? "?mode=guest" : "";
    router.push(`/general${guestParam}`);
  };

  const handleCartClick = () => {
    // ✨ Guardar selección en sessionStorage antes de navegar al carrito
    // Esto permite restaurar la selección cuando el usuario retrocede
    if (globalThis.window !== undefined) {
      try {
        sessionStorage.setItem('vehiclePayments_selection', JSON.stringify(selected));
        
        // ✨ NUEVO: Guardar vehículos efímeros y deudas (SOLO en modo invitado)
        if (isGuestMode) {
          saveEphemeralVehiclesData({
            ephemeralVehicles,
            ephemeralDebts: Array.from(ephemeralDebts.entries()),
            hiddenSavedVehicles: Array.from(hiddenSavedVehicles),
            newlyCreatedSavedVehicles: Array.from(newlyCreatedSavedVehicles),
          });
        }
      } catch (error) {
        console.warn('⚠️ [VehiclePaymentsClient.handleCartClick] Error al guardar selección:', error);
      }
    }
    
    const guestParam = isGuestMode ? "?mode=guest" : "";
    router.push(`/cart${guestParam}`);
  };

  // Handler para confirmar vehículo desde dialog
  const handleConfirmVehicle = (saveToGarageValue?: boolean) => {
    const effectiveSaveToGarage = isGuestMode ? false : (saveToGarageValue ?? false);
    
    // Actualizar el estado local
    setSaveToGarage(effectiveSaveToGarage);
    
    // ✨ Mostrar skeleton mientras se crea el vehículo
    if (currentPlate) {
      // El departamento se obtendrá después cuando el vehículo se cree y aparezca en vehicles
      // Por ahora, dejamos departmentName como undefined
      const creatingVehicleData = {
        plate: currentPlate,
        department: undefined, // Se actualizará cuando se detecte el vehículo creado
        isEphemeral: !effectiveSaveToGarage,
      };
      
      setCreatingVehicle(creatingVehicleData);
      
      // Si se va a guardar, guardar la placa en el ref para detectarla después
      if (effectiveSaveToGarage) {
        creatingPlateRef.current = currentPlate;
      }
    }
    
    // Pasar el valor de saveToGarage al handler directamente
    handleConfirmOwner(effectiveSaveToGarage);
  };

  // Helper: Verificar si un vehículo está en la lista de pagables
  const isVehicleInPayableList = useCallback((plate: string, vehicleList: typeof payableVehicles): boolean => {
    return vehicleList.some((v) => v.plate?.toUpperCase() === plate.toUpperCase());
  }, []);

  // Helper: Procesar vehículo recién creado desde el ref
  const processNewlyCreatedVehicle = useCallback((plateToFind: string) => {
    const newlyCreatedVehicle = vehicles.find(
      (v) => v.plate?.toUpperCase() === plateToFind.toUpperCase()
    );

    if (!newlyCreatedVehicle) {
      return;
    }

    const vehicleKey = `${newlyCreatedVehicle.plate}-${newlyCreatedVehicle.meta?.department ?? ""}`;
    
    // Agregar el vehículo al Set de recién creados
    setNewlyCreatedSavedVehicles((prev) => {
      const next = new Set(prev);
      next.add(vehicleKey);
      return next;
    });
    
    // Ocultar skeleton si el vehículo está en la lista de pagables
    if (creatingVehicle && !creatingVehicle.isEphemeral && creatingVehicle.plate === plateToFind) {
      if (isVehicleInPayableList(plateToFind, payableVehicles)) {
        setCreatingVehicle(null);
      }
    }
    
    // Limpiar el ref después de detectar el vehículo
    creatingPlateRef.current = null;
  }, [vehicles, creatingVehicle, payableVehicles, isVehicleInPayableList]);

  // Helper: Verificar y limpiar vehículo en creación
  const checkAndClearCreatingVehicle = useCallback((plateToFind: string) => {
    if (!isVehicleInPayableList(plateToFind, payableVehicles)) {
      return;
    }

    setCreatingVehicle(null);
    if (creatingPlateRef.current === plateToFind) {
      creatingPlateRef.current = null;
    }
  }, [payableVehicles, isVehicleInPayableList]);

  // ✨ Detectar vehículos guardados recién creados después de refetchUserVehicles
  // Cuando se crea un vehículo guardado, refetchUserVehicles actualiza vehicles
  // Detectamos el nuevo vehículo y lo agregamos al Set con su key correcta
  React.useEffect(() => {
    // Solo procesar si tenemos una placa guardada en el ref Y el vehículo existe en la lista
    // IMPORTANTE: NO verificar isCreatingVehicles aquí porque puede ser false
    // cuando se establece creatingVehicle pero aún no ha empezado la creación
    if (vehicles.length > 0 && creatingPlateRef.current) {
      processNewlyCreatedVehicle(creatingPlateRef.current);
    }
    
    // Verificar si el vehículo que se está creando ya está en payableVehicles
    // Esto es necesario porque el vehículo puede aparecer en payableVehicles antes
    // de que se actualice vehicles (para vehículos guardados)
    // IMPORTANTE: Solo verificar si creatingVehicle existe y no es efímero
    if (creatingVehicle && !creatingVehicle.isEphemeral) {
      checkAndClearCreatingVehicle(creatingVehicle.plate);
    }
  }, [isCreatingVehicles, vehicles, creatingVehicle, payableVehicles, processNewlyCreatedVehicle, checkAndClearCreatingVehicle]);

  // ✨ Ocultar skeleton cuando el vehículo efímero se ha agregado
  React.useEffect(() => {
    if (creatingVehicle?.isEphemeral) {
      // Verificar si el vehículo efímero ya está en la lista
      const vehicleExists = ephemeralVehicles.some(
        (v) => v.plate?.toUpperCase() === creatingVehicle.plate?.toUpperCase()
      );
      
      if (vehicleExists) {
        setCreatingVehicle(null);
      }
    }
  }, [ephemeralVehicles, creatingVehicle]);

  // ✨ Handler para eliminar vehículo (botón X)
  // - Si es efímero: eliminar de ephemeralVehicles
  // - Si es guardado: ocultar temporalmente (agregar a hiddenSavedVehicles)
  const handleRemoveVehicle = useCallback((vehicleId: string, plate: string, department?: string) => {
    const isEphemeral = vehicleId.startsWith("ephemeral-");
    
    if (isEphemeral) {
      // ✅ Eliminar efímero: remover de ephemeralVehicles
      setEphemeralVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
      
      // También limpiar deudas efímeras asociadas
      if (department) {
        const ephemeralKey = getEphemeralDebtKey(plate, department);
        setEphemeralDebts((prev) => {
          const next = new Map(prev);
          next.delete(ephemeralKey);
          return next;
        });
      }
    } else {
      // ✅ Ocultar guardado temporalmente: agregar a hiddenSavedVehicles
      const vehicleKey = `${plate}-${department ?? ""}`;
      setHiddenSavedVehicles((prev) => {
        const next = new Set(prev);
        next.add(vehicleKey);
        return next;
      });
    }
  }, [setEphemeralVehicles, setEphemeralDebts]);

  // Calcular si botones están deshabilitados
  const payDisabled =
    selectedItems.length === 0 || selectedItems.every((item) => item.price === 0);

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en VehiclePaymentsClient", error, {
          component: "VehiclePaymentsClient",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showShoppingCart={false}
          showMenu={false}
          showCalendar={false}
          showInfo={false}
          showRefresh={false}
          title="Trámites vehiculares"
          addButtonLabel="Añadir placa"
          onAdd={() => setOpenSheet(true)}
          onCartClick={handleCartClick}
          onBack={handleBack}
        />

        <div className="main-container">
          <div className={styles.addPlateContainer}>
            {/* Input de placa */}
            <PlateInputSection
              plateInput={plateInput}
              onPlateInputChange={handlePlateInputChange}
              municipality={municipality}
              onMunicipalityChange={handleMunicipalityChange}
              onAddPlateClick={handleAddPlateClick}
              isLoading={isLoadingVehicleInfo}
            />

            {/* Lista de vehículos */}
            <VehiclePaymentsList
              payableVehicles={filteredPayableVehicles}
              loadingVehicles={loadingVehicles}
              ephemeralDebts={ephemeralDebts}
              hasLoadedVehicles={hasLoadedRef.current}
              selected={selected}
              onToggleSelect={toggleSelect}
              isCreatingVehicles={isCreatingVehicles}
              userVehiclesWithDebts={userVehiclesWithDebts}
              municipalitiesMap={municipalitiesMap}
              onRemoveVehicle={handleRemoveVehicle}
              creatingVehicle={creatingVehicle}
            />
          </div>

          {/* Footer con acciones de pago */}
          <div className={styles.footer}>
            <PayActions
              selectedItems={selectedItems}
              loadingVehicles={loadingVehiclesList}
              payDisabled={payDisabled}
              addDisabled={payDisabled}
              selected={selected}
              ephemeralVehicles={ephemeralVehicles}
              ephemeralDebts={ephemeralDebts}
              hiddenSavedVehicles={hiddenSavedVehicles}
              newlyCreatedSavedVehicles={newlyCreatedSavedVehicles}
            />
          </div>

          {/* Dialog de confirmación de propietario */}
          <ConfirmOwnerDialog
            visible={showConfirmDialog}
            onHide={handleCancelConfirm}
            onConfirm={handleConfirmVehicle}
            onCancel={handleCancelConfirm}
            plate={currentPlate}
            documentSuffix={ownerDocumentSuffix}
            origin={isGuestMode ? undefined : "vehicle-payments"}
          />

          {/* Dialog de sin coincidencias */}
          <NoMatchesDialog
            visible={showNoMatchesDialog}
            onHide={handleCloseNoMatches}
          />

          {/* AddEntitySheet para formulario completo */}
          <AddEntitySheet
            type="vehicle"
            visible={openSheet}
            onHide={() => setOpenSheet(false)}
            origin={isGuestMode ? undefined : "vehicle-payments"}
            onToggleChange={(checked: boolean) => {
              setSaveToGarage(isGuestMode ? false : !!checked);
            }}
            onConfirm={(entity, persisted) => {
              const shouldPersist = isGuestMode ? false : persisted;

              if (entity && !shouldPersist && "plate" in entity) {
                setSelected({});
                setEphemeralVehicles((prev) => {
                  const exists = prev.some((x) => x.plate === entity.plate);
                  if (exists) return prev.map((x) => (x.plate === entity.plate ? entity : x));
                  return [...prev, entity];
                });
              }
              setOpenSheet(false);
              setSaveToGarage(false);
            }}
          />
        </div>
      </>
    </ErrorBoundary>
  );
};

export default VehiclePaymentsClient;

