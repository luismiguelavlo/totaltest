"use client";

import React from "react";
import { Vehicles } from "@/app/(auth)/_components/shared/dialog-vehicles/Vehicles";
import { VehicleByDocument } from "@/core/entities/vehicle.entity";

interface VehiclesRegistrationDialogProps {
  /** Si el dialog es visible */
  visible: boolean;
  /** Vehículos a mostrar */
  vehicles: VehicleByDocument[];
  /** Si se están creando vehículos */
  loading: boolean;
  /** Handler para confirmar vehículos */
  onConfirm: (filteredVehicles?: VehicleByDocument[]) => Promise<void>;
  /** Handler para confirmar y añadir otros */
  onConfirmAndAddOthers: (filteredVehicles?: VehicleByDocument[]) => Promise<void>;
  /** Handler para cancelar/cerrar */
  onCancel: () => void;
}

/**
 * Componente wrapper para el dialog de vehículos encontrados post-registro.
 * Encapsula la lógica de presentación del dialog de vehículos.
 */
export const VehiclesRegistrationDialog: React.FC<VehiclesRegistrationDialogProps> = ({
  visible,
  vehicles,
  loading,
  onConfirm,
  onConfirmAndAddOthers,
  onCancel,
}) => {
  if (!vehicles || vehicles.length === 0) {
    return null;
  }

  return (
    <Vehicles
      visible={visible}
      onHide={onCancel}
      onConfirm={onConfirm}
      onConfirmAndAddOthers={onConfirmAndAddOthers}
      onCancel={onCancel}
      vehicles={vehicles}
      loading={loading}
    />
  );
};

VehiclesRegistrationDialog.displayName = "VehiclesRegistrationDialog";

