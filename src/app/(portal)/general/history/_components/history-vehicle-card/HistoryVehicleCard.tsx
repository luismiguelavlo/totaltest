"use client";

import React from "react";
import { HistoryPaymentItem } from "../history-payment-item/HistoryPaymentItem";
import styles from "./HistoryVehicleCard.module.scss";

interface Vehicle {
  plate: string;
  location: string;
  make: string;
  year: string;
  type: string;
  engine: string;
  image: string;
}

interface Payment {
  id: string;
  name: string;
  validity?: string;
  price: number;
  status: 'pending' | 'warning' | 'selected';
  daysRemaining?: number;
  validities?: string[];
  entityType?: 'vehicle' | 'property';
  entityId?: string;
}

interface HistoryVehicleCardProps {
  vehicle: Vehicle;
  payments: Payment[];
  onClick?: () => void;
}

const HistoryVehicleCard: React.FC<HistoryVehicleCardProps> = React.memo(({ 
  vehicle, 
  payments,
  onClick
}) => {
  // No usar onClick en el card principal, solo los items de pago son clickeables
  return (
    <div className={styles.vehicleCard}>
      {/* Header del vehículo */}
      <div className={styles.vehicleHeader}>
        <img 
          className={styles.vehicleImage}
          src={vehicle.image}
          alt={`Vehículo ${vehicle.plate}`}
          style={{ 
            maskImage: `url(${vehicle.image})`,
            WebkitMaskImage: `url(${vehicle.image})`,
          } as React.CSSProperties}
        />
        <span className={styles.vehiclePlate}>{vehicle.plate}</span>
      </div>
      
      {/* Información del vehículo */}
      <div className={styles.vehicleDetails}>
        {vehicle.location && (
          <div className={styles.lineContainer}>
            <div className={styles.line}>{vehicle.location}</div>
          </div>
        )}
        {(vehicle.make || vehicle.year) && (
          <div className={styles.lineContainer}>
            {vehicle.make && <div className={styles.line}>{vehicle.make}</div>}
            {vehicle.year && <div className={styles.line}>{vehicle.year}</div>}
          </div>
        )}
        {(vehicle.type || vehicle.engine) && (
          <div className={styles.lineContainer}>
            {vehicle.type ? <div className={styles.line}>{vehicle.type}</div> : null}
            {vehicle.engine ? <div className={styles.line}>{vehicle.engine}</div> : null}
          </div>
        )}
      </div>
      
      {/* Lista de pagos */}
      <div className={styles.paymentsList}>
        {payments.map((payment) => (
          <HistoryPaymentItem
            key={payment.id}
            payment={payment}
            entityType={payment.entityType ?? 'vehicle'}
            entityId={payment.entityId ?? vehicle.plate}
          />
        ))}
      </div>
    </div>
  );
});

HistoryVehicleCard.displayName = "HistoryVehicleCard";

export { HistoryVehicleCard };
