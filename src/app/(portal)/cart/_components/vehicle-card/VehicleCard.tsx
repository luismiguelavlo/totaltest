"use client";

import React from "react";
import Image from "next/image";
import { PaymentItem } from "../payment-item/PaymentItem";
import styles from "./VehicleCard.module.scss";

interface Vehicle {
  plate: string;
  location?: string;
  department?: string;
  municipality?: string;
  make: string;
  model: string;
  type: string;
  displacement?: string | number;
  engine?: string;
  image?: string; // ✨ Agregar imagen del vehículo
}

interface Payment {
  id: string;
  name: string;
  validity?: string;
  price: number;
  status: 'pending' | 'warning' | 'selected' | 'expired';
  daysRemaining?: number;
  isSelected: boolean;
  validities?: string[];
}

interface VehicleCardProps {
  vehicle: Vehicle;
  payments: Payment[];
  onPaymentSelect: (paymentId: string) => void;
  onClose?: () => void;
  isLoading?: boolean; // ✨ NUEVO: prop para mostrar loading overlay
}

const VehicleCard: React.FC<VehicleCardProps> = React.memo(({
  vehicle,
  payments,
  onPaymentSelect,
  onClose,
  isLoading = false
}) => {
  const locationParts = (vehicle.location ?? "").trim().split(/\s+/);
  const fallbackDepartment = vehicle.department ?? locationParts[0] ?? "";
  const fallbackMunicipality =
    vehicle.municipality ??
    (locationParts.length > 1 ? locationParts.slice(1).join(" ") : "");
  const displacementValue =
    vehicle.displacement ?? vehicle.engine ?? "";

  return (
    <div className={styles.vehicleCard}>
      {isLoading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.mask} />
          <div className={styles.loadingContent}>
            <Image
              src="/imgs/Diseño logo.gif"
              alt="Cargando..."
              width={100}
              height={100}
              className={styles.loadingGif}
              unoptimized
            />
          </div>
        </div>
      )}
      
      {/* Header del vehículo */}
      <div className={styles.vehicleHeader}>
        <div className={styles.vehicleInfoLeft}>
          <Image 
            src={vehicle.image ?? "/imgs/carnew.svg"} 
            alt="Vehículo" 
            width={24}
            height={24}
            className={styles.vehicleIcon}
            loading="lazy"
          />
          <span className={styles.vehiclePlate}>{vehicle.plate}</span>
        </div>
        <div className={styles.headerRight}>
          {onClose && (
            <div className={styles.closeChip}>
              <button className={styles.closeButton} onClick={onClose} aria-label="Quitar del carrito">✕</button>
            </div>
          )}
        </div>
      </div>
      
      {/* Información del vehículo - Cambiar a estructura similar a DocumentCard */}
      <div className={styles.vehicleDetails}>
        <div className={styles.detailItem}>
          <span className={styles.detailValue}>{fallbackDepartment}</span>
          <span className={styles.detailValue}>{fallbackMunicipality}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailValue}>{vehicle.make}</span>
          <span className={styles.detailValue}> {vehicle.model}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailValue}>{vehicle.type} </span>
          <span className={styles.detailValue}>{displacementValue}</span>
        </div>
      </div>
      
      {/* Lista de pagos */}
      <div className={styles.paymentsList}>
        {payments.map((payment) => (
          <PaymentItem
            key={payment.id}
            payment={payment}
            onSelect={onPaymentSelect}
            isSelected={payment.isSelected}
          />
        ))}
      </div>
    </div>
  );
});

VehicleCard.displayName = "VehicleCard";

export { VehicleCard };