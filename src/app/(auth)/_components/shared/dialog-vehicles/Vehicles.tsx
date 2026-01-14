"use client";

import React, { useMemo, useState, useCallback } from "react";
import { Dialog } from "primereact/dialog";
import { Button } from "primereact/button";
import { VehicleCard } from "../../register/vehicle-card/VehicleCard";
import { VehicleByDocument } from "@/core/entities/vehicle.entity";
import { VehicleType } from "../vehicle.types";
import { logger } from "@/utils/logger";
import styles from "./Vehicles.module.scss";

// Re-exportar VehicleType para mantener compatibilidad con código existente
export { VehicleType };

interface Vehicle {
  type: VehicleType;
  image: string;
  plate: string;
  brand: string;
  model: string;
  capacity: string;
  city: string;
  state: string;
}

interface VehiclesDialogProps {
  visible: boolean;
  onHide: () => void;
  onConfirm: (filteredVehicles: VehicleByDocument[]) => void;
  onConfirmAndAddOthers: (filteredVehicles: VehicleByDocument[]) => void;
  onCancel: () => void;
  vehicles?: VehicleByDocument[];
  loading?: boolean;
}

const mapVehicleByDocumentToVehicle = (vehicleByDoc: VehicleByDocument): Vehicle => {
  // Mapear class a VehicleType
  const clase = vehicleByDoc.class?.toUpperCase() ?? "";
  let type: VehicleType = VehicleType.CAR;
  
  if (clase.includes("MOTOCICLETA")) {
    type = VehicleType.MOTORCYCLE;
  } else if (clase.includes("AUTOMOVIL") || clase.includes("CAMIONETA")) {
    type = VehicleType.CAR;
  } else if (clase.includes("CAMION")) {
    type = VehicleType.TRUCK;
  } else if (clase.includes("BUS") || clase.includes("BUSETA")) {
    type = VehicleType.BUS;
  }

  // Determinar imagen según el tipo usando los iconos correctos de icons.ts
  let image = "/imgs/Carro.svg"; // Por defecto: carro
  if (type === VehicleType.MOTORCYCLE) {
    image = "/imgs/Motocicleta.svg";
  } else if (type === VehicleType.TRUCK) {
    image = "/imgs/Camion.svg"; // Usar Camion.svg (también existe Camionv2.svg)
  } else if (type === VehicleType.BUS) {
    image = "/imgs/Bus.svg";
  }

  return {
    type,
    image,
    plate: vehicleByDoc.plate ?? "",
    brand: vehicleByDoc.brand ?? "",
    model: String(vehicleByDoc.model ?? ""),
    capacity: String(vehicleByDoc.engine ?? ""),
    city: vehicleByDoc.municipality ?? "",
    state: vehicleByDoc.department ?? "",
  };
};

export const Vehicles: React.FC<VehiclesDialogProps> = ({
  visible,
  onHide,
  onConfirm,
  onConfirmAndAddOthers,
  onCancel,
  vehicles = [],
  loading = false,
}) => {
  // Estado local para manejar los vehículos (permite eliminarlos antes de confirmar)
  const [localVehicles, setLocalVehicles] = useState<VehicleByDocument[]>(vehicles ?? []);
  // Estado local para el loading de los botones
  const [isConfirming, setIsConfirming] = useState(false);
  const [isConfirmingAndAdding, setIsConfirmingAndAdding] = useState(false);

  // Sincronizar con el prop vehicles cuando cambia o cuando se abre/cierra el diálogo
  React.useEffect(() => {
    if (visible) {
      // Cuando se abre el diálogo, resetear a los vehículos originales
      setLocalVehicles(vehicles ?? []);
      // Resetear estados de loading al abrir el diálogo
      setIsConfirming(false);
      setIsConfirmingAndAdding(false);
    }
  }, [vehicles, visible]);

  // Función para eliminar un vehículo por placa
  const handleRemoveVehicle = useCallback((plate: string) => {
    setLocalVehicles((prev) => prev.filter((v) => v.plate !== plate));
  }, []);

  const mappedVehicles = useMemo(() => {
    return localVehicles.map(mapVehicleByDocumentToVehicle);
  }, [localVehicles]);

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      modal={true}
      showHeader={false}
      draggable={false}
      resizable={false}
      appendTo={typeof window !== "undefined" ? document.body : undefined}
      baseZIndex={1000000000001}
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      maskClassName={styles.mask}
      position="bottom"
      blockScroll={true}
      dismissableMask={true}
      closable={false}
      breakpoints={{ '960px': '100vw' }}
    >
      <div className={styles.container}>
        {/* Título */}
        <h2 className="dialogTitle">Vehículos asociados</h2>

        {/* Subtítulo */}
        <p className="dialogSubtitle">
          Encontramos los siguientes vehículos asociados a tu número de documento, ¿Quieres añadirlos como tus vehículos?
        </p>

        {/* Lista de vehículos */}
        <div className={styles.vehiclesList}>
          {mappedVehicles.length === 0 ? (
            <p className={styles.emptyMessage}>
              No hay vehículos para añadir. Puedes cerrar este diálogo.
            </p>
          ) : (
            mappedVehicles.map((vehicle) => (
              <VehicleCard
                key={vehicle.plate}
                vehicle={vehicle}
                showCloseIcon={true}
                onClose={() => handleRemoveVehicle(vehicle.plate)}
              />
            ))
          )}
        </div>

        {/* Botones */}
        <div className={styles.buttonContainer}>
          <Button
            label={isConfirming ? "Creando vehículos..." : "Confirmar"}
            onClick={async () => {
              // Pasar solo los vehículos que quedan
              if (localVehicles.length > 0) {
                setIsConfirming(true);
                try {
                  await onConfirm(localVehicles);
                } catch (error) {
                  setIsConfirming(false);
                  // Log del error para debugging
                  logger.error('Error al confirmar vehículos', error as Error, {
                    component: 'Vehicles',
                    action: 'onConfirm',
                  });
                }
              } else {
                onCancel(); // Si no hay vehículos, cerrar el diálogo
              }
            }}
            className="p-button-primary"
            aria-label="Confirmar"
            disabled={localVehicles.length === 0 || isConfirming || isConfirmingAndAdding}
            loading={isConfirming}
          />
          <Button
            label={isConfirmingAndAdding ? "Creando vehículos..." : "Confirmar y añadir otros vehículos"}
            onClick={async () => {
              // Pasar solo los vehículos que quedan
              if (localVehicles.length > 0) {
                setIsConfirmingAndAdding(true);
                try {
                  await onConfirmAndAddOthers(localVehicles);
                } catch (error) {
                  setIsConfirmingAndAdding(false);
                  // Log del error para debugging
                  logger.error('Error al confirmar y añadir otros vehículos', error as Error, {
                    component: 'Vehicles',
                    action: 'onConfirmAndAddOthers',
                  });
                }
              } else {
                onCancel(); // Si no hay vehículos, cerrar el diálogo
              }
            }}
            className="p-button-secondary"
            aria-label="Confirmar y añadir otros vehículos"
            disabled={localVehicles.length === 0 || isConfirming || isConfirmingAndAdding}
            loading={isConfirmingAndAdding}
          />
          <Button
            label="Cancelar"
            onClick={onCancel}
            className="p-button-transparent"
            aria-label="Cancelar"
            disabled={isConfirming || isConfirmingAndAdding}
          />
        </div>
      </div>
    </Dialog>
  );
};
