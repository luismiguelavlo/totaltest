"use client";

import React from "react";
import { VehicleCard } from "@/app/(portal)/cart/_components/vehicle-card/VehicleCard";
import {
  buildValidityCacheKey,
  getCachedValidity,
  getPendingRequest,
  ValidityCacheEntry,
} from "@/utils/validityCache";
import { getEphemeralDebtKey } from "@/helpers/vehiclePayments.utils";
import {
  buildVehicleHeader,
  buildPayments,
  getMunicipalityNameById,
  VehicleHeaderData,
  PaymentItemData,
  GetMunicipalityNameOptions,
} from "@/utils/vehicle-payment-builders";
import { UserVehicle } from "@/core/entities/vehicle.entity";
import { Municipality } from "@/core/entities/location.entity";
import styles from "../../page.module.scss";

// ============================================================================
// TYPES
// ============================================================================

interface VehicleForList {
  id: string;
  plate: string;
  municipalityId?: number;
  meta?: {
    department?: string;
    city?: string;
    make?: string;
    year?: string;
    kind?: string;
    cc?: string;
    engine?: string;
  };
  validities?: Array<{
    id: string;
    title: string;
    date?: string;
    price?: number;
  }>;
}

interface VehiclePaymentsListProps {
  /** Lista de vehículos pagables */
  payableVehicles: VehicleForList[];
  /** Set de vehículos que están cargando */
  loadingVehicles: Set<string>;
  /** Mapa de deudas efímeras */
  ephemeralDebts: Map<string, ValidityCacheEntry>;
  /** Set de vehículos que ya intentaron cargar deudas */
  hasLoadedVehicles: Set<string>;
  /** Estado de selección */
  selected: Record<string, boolean>;
  /** Handler para toggle de selección */
  onToggleSelect: (id: string) => void;
  /** Si está creando vehículos */
  isCreatingVehicles: boolean;
  /** Vehículos del usuario con deudas */
  userVehiclesWithDebts: UserVehicle[];
  /** Mapa de municipios por departamento */
  municipalitiesMap: Map<number, Municipality[]>;
  /** Handler para eliminar vehículo (botón X) */
  onRemoveVehicle?: (vehicleId: string, plate: string, department?: string) => void;
  /** Vehículo que se está creando actualmente (para mostrar skeleton) */
  creatingVehicle?: { plate: string; department?: string; isEphemeral: boolean } | null;
}

// ============================================================================
// SKELETON COMPONENTS
// ============================================================================

const VehicleCardSkeleton: React.FC<{
  plate?: string;
  showLoadingOverlay?: boolean;
}> = ({ plate }) => (
  <div
    className={styles.skeletonCard}
    aria-busy="true"
    aria-live="polite"
    aria-label={plate ? `Cargando información de ${plate}` : "Creando vehículo, por favor espera"}
  >
    {/* Header */}
    <div className={styles.skeletonHeader} />

    {/* Detalles del vehículo - 3 filas */}
    <div className={styles.skeletonVehicleDetails}>
      <div className={styles.skeletonDetailItem}>
        <div className={styles.skeletonDetailValue} />
        <div className={styles.skeletonDetailValue} />
      </div>
      <div className={styles.skeletonDetailItem}>
        <div className={styles.skeletonDetailValue} />
        <div className={styles.skeletonDetailValue} />
      </div>
      <div className={styles.skeletonDetailItem}>
        <div className={styles.skeletonDetailValue} />
        <div className={styles.skeletonDetailValue} />
      </div>
    </div>

    {/* Lista de pagos */}
    <div className={styles.skeletonPaymentsList}>
      <div className={styles.skeletonPaymentItem} />
    </div>
  </div>
);

const EmptyState: React.FC = () => (
  <div className={styles.emptyState}>
    <img
      src="/imgs/carnewv2.svg"
      alt="Sin vehículos"
      className={styles.emptyStateImage}
    />
    <p className="emptyTitle">Sin vehículos añadidos</p>
  </div>
);

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Verifica si hay caché para un vehículo (efímero o normal)
 */
const checkVehicleCache = (
  isEphemeral: boolean,
  cacheKey: string | null,
  plate: string,
  department: string | undefined,
  ephemeralDebts: Map<string, ValidityCacheEntry>
): boolean => {
  if (!cacheKey) {
    return false;
  }

  if (isEphemeral) {
    const ephemeralKey = getEphemeralDebtKey(plate, department ?? "");
    return ephemeralDebts.has(ephemeralKey);
  }

  return getCachedValidity(cacheKey) !== null;
};

const getUserVehicleById = (
  vehicleId: string,
  userVehiclesWithDebts: UserVehicle[]
): UserVehicle | undefined => {
  return userVehiclesWithDebts.find((v) => v.id === vehicleId);
};

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Lista de vehículos con sus pagos disponibles.
 */
const VehiclePaymentsList: React.FC<VehiclePaymentsListProps> = ({
  payableVehicles,
  loadingVehicles,
  ephemeralDebts,
  hasLoadedVehicles,
  selected,
  onToggleSelect,
  isCreatingVehicles,
  userVehiclesWithDebts,
  municipalitiesMap,
  onRemoveVehicle,
  creatingVehicle,
}) => {
  // Empty state
  if (payableVehicles.length === 0 && !isCreatingVehicles && !creatingVehicle) {
    return <EmptyState />;
  }

  // ✨ Verificar si el vehículo que se está creando ya está en la lista
  const creatingVehicleExists = creatingVehicle
    ? payableVehicles.some(
        (v) =>
          v.plate?.toUpperCase() === creatingVehicle.plate.toUpperCase() &&
          (v.meta?.department ?? "") === (creatingVehicle.department ?? "")
      )
    : false;

  return (
    <>
      {/* ✨ Skeleton específico para el vehículo que se está creando */}
      {creatingVehicle && !creatingVehicleExists && (
        <VehicleCardSkeleton key={`creating-${creatingVehicle.plate}`} plate={creatingVehicle.plate} />
      )}

      {/* Lista de vehículos */}
      {payableVehicles.map((veh) => {
        const vehicleKey = `${veh.plate}-${veh.meta?.department}`;
        const isLoadingLocally = loadingVehicles.has(vehicleKey);
        const cacheKey = buildValidityCacheKey({
          plate: veh.plate,
          department: veh.meta?.department,
          title: "Tran. Municipal",
        });
        const hasPendingRequest = cacheKey ? getPendingRequest(cacheKey) !== null : false;

        const isEphemeral = veh.id?.startsWith("ephemeral-");
        const hasCache = checkVehicleCache(
          isEphemeral,
          cacheKey,
          veh.plate,
          veh.meta?.department,
          ephemeralDebts
        );

        const hasTranMunicipal = (veh.validities ?? []).some((v) => v.title === "Tran. Municipal");
        const hasTriedLoadDebts = hasLoadedVehicles.has(vehicleKey);

        const isVehicleLoading =
          isLoadingLocally ||
          hasPendingRequest ||
          (!hasTriedLoadDebts && hasTranMunicipal && !hasCache);

        // Mostrar skeleton
        if (isVehicleLoading) {
          return (
            <VehicleCardSkeleton
              key={veh.id}
              plate={veh.plate}
            />
          );
        }

        // Construir header del vehículo
        const vehicleHeader: VehicleHeaderData = buildVehicleHeader(
          veh as unknown as Record<string, unknown>,
          { municipalitiesMap } as GetMunicipalityNameOptions
        );

        // Construir pagos
        const payments: PaymentItemData[] = buildPayments(
          veh as unknown as Record<string, unknown>,
          {
            getUserVehicleById: (id) => getUserVehicleById(id, userVehiclesWithDebts),
            loadingVehicles,
            ephemeralDebts,
            selected,
          }
        );

        // ✨ Handler para el botón X (onClose)
        const handleClose = onRemoveVehicle
          ? () => {
              onRemoveVehicle(veh.id, veh.plate, veh.meta?.department);
            }
          : undefined;

        return (
          <VehicleCard
            key={veh.id}
            vehicle={vehicleHeader}
            payments={payments}
            onPaymentSelect={onToggleSelect}
            onClose={handleClose}
            isLoading={false}
          />
        );
      })}
    </>
  );
};

VehiclePaymentsList.displayName = "VehiclePaymentsList";

export { VehiclePaymentsList };

