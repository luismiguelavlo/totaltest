import React from "react";
import styles from "./../../../register/page.module.scss";
import { VehicleType } from "../../shared/vehicle.types";
import { Button } from "primereact/button";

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

interface Props {
  vehicle: Vehicle;
  showCloseIcon?: boolean;
  onClose?: () => void;
}

export const VehicleCard = ({ vehicle, showCloseIcon = true, onClose }: Props) => {
  const handleCloseClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className={styles.vehicleDetails}>
      <div className={styles.vehicleContainer}>
        <img
          src={vehicle.image}
          alt={vehicle.type}
          className={styles.vehicleImage}
        />
        <p className={styles.vehiclePlate}>{vehicle.plate}</p>
        {showCloseIcon && (
          <Button
            className={`p-button-transparent ${styles.customeButtonClose}`}
            icon="pi pi-times"
            onClick={handleCloseClick}
            aria-label={`Eliminar vehículo ${vehicle.plate}`}
          />
        )}
      </div>
      <div className={styles.carDetails}>
        <div className={styles.vehicleInfo}>
          <span className={styles.vehicleInfoText}>{vehicle.state}</span>
          <span className={styles.vehicleInfoText}>{vehicle.city}</span>
        </div>
        <div className={styles.vehicleInfo}>
          <span className={styles.vehicleInfoText}>{vehicle.brand}</span>
          <span className={styles.vehicleInfoText}>{vehicle.model}</span>
        </div>
        <div className={styles.vehicleInfo}>
          <span className={styles.vehicleInfoText}>{vehicle.type}</span>
          <span className={styles.vehicleInfoText}>{vehicle.capacity}</span>
        </div>
      </div>
    </div>
  );
};
