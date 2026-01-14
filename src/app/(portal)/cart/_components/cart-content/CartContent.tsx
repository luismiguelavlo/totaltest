import React, { useMemo } from "react";
import Image from "next/image";
import { VehicleCard } from "../vehicle-card/VehicleCard";
import { DocumentCard } from "../document-card/DocumentCard";
import { Vehicle, Document, Payment } from "@/types/cart.types";
import styles from "./CartContent.module.scss";

interface VehicleWithPayments {
  vehicle: Vehicle;
  payments: Payment[];
}

interface CartContentProps {
  vehicle: Vehicle;
  document: Document;
  vehiclePayments: Payment[];
  vehiclesWithPayments?: VehicleWithPayments[];
  documentPayments: Payment[];
  onVehiclePaymentSelect: (paymentId: string) => void;
  onDocumentPaymentSelect: (paymentId: string) => void;
  onRemoveVehicle?: (itemIds: string[]) => void;
  onRemoveDocument?: () => void;
}

export const CartContent: React.FC<CartContentProps> = ({
  vehicle,
  document,
  vehiclePayments,
  vehiclesWithPayments,
  documentPayments,
  onVehiclePaymentSelect,
  onDocumentPaymentSelect,
  onRemoveVehicle,
  onRemoveDocument
}) => {
  // Helper: Determinar qué vehículos renderizar
  // Usar vehiclesWithPayments si está disponible (agrupado por vehículo), sino usar vehiclePayments (compatibilidad)
  const getVehiclesToRender = (): VehicleWithPayments[] => {
    if (vehiclesWithPayments && vehiclesWithPayments.length > 0) {
      return vehiclesWithPayments;
    }
    
    if (vehiclePayments && vehiclePayments.length > 0) {
      return [{ vehicle, payments: vehiclePayments }];
    }
    
    return [];
  };

  const vehiclesToRender = getVehiclesToRender();
  
  const isEmpty = vehiclesToRender.length === 0 && (!documentPayments || documentPayments.length === 0);

  // Calcular el total de trámites (todos los pagos, no solo los seleccionados)
  const totalTramites = useMemo(() => {
    const vehiclePaymentsCount = vehiclesToRender.reduce((sum, vwp) => sum + vwp.payments.length, 0);
    const documentPaymentsCount = documentPayments?.length ?? 0;
    return vehiclePaymentsCount + documentPaymentsCount;
  }, [vehiclesToRender, documentPayments]);

  return (
    <div className={styles.cartContent}	>
      {!isEmpty && totalTramites > 0 && (
        <p className={`subtitle ${styles.tramitesCount}`}>
          ({totalTramites}) Trámites
        </p>
      )}
      {isEmpty && (
        <div className={styles.emptyWrapper}>
          <div className={styles.emptyIcon}>
            <Image 
              src="/imgs/carrito_vacio.svg" 
              alt="Carrito vacío" 
              width={169} 
              height={169}
              loading="lazy"
            />
          </div>
          <p className="emptyTitle">No tienes trámites añadidos al carrito</p>
        </div>
      )}

      {vehiclesToRender.map((vehicleWithPayments, index) => {
        // Crear función específica para este vehículo que elimina solo sus items
        const handleRemoveThisVehicle = () => {
          if (onRemoveVehicle) {
            // Extraer los IDs de los payments (que corresponden a los item IDs en Redux)
            const itemIds = vehicleWithPayments.payments.map((payment) => payment.id);
            onRemoveVehicle(itemIds);
          }
        };

        return (
          <div key={`vehicle-${vehicleWithPayments.vehicle.plate}-${index}`} className="entity--vehicle">
            <VehicleCard
              vehicle={vehicleWithPayments.vehicle}
              payments={vehicleWithPayments.payments}
              onPaymentSelect={onVehiclePaymentSelect}
              onClose={handleRemoveThisVehicle}
            />
          </div>
        );
      })}
      
      {documentPayments && documentPayments.length > 0 && (
        <div className="entity--property">
          <DocumentCard
            document={document}
            payments={documentPayments}
            onPaymentSelect={onDocumentPaymentSelect}
            onClose={onRemoveDocument}
          />
        </div>
      )}
    </div>
  );
};
