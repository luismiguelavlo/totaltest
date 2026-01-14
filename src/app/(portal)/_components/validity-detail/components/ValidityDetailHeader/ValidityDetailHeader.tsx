'use client';

/**
 * Header component for ValidityDetail
 *
 * Renders either a vehicle or property header based on entity type.
 *
 * @module ValidityDetailHeader
 * @since 1.0.0
 */

import React from 'react';
import CardValidities from '../../../card-validities/CardValidities';
import EntitySummary from '../../../../general/components/EntitySummary/EntitySummary';
import { VehicleType } from '@/app/(auth)/_components/shared/vehicle.types';
import type { ValidityDetailHeaderProps } from '@/types/validity-detail.types';

/**
 * Convierte un string a VehicleType enum
 * @param type - String del tipo de vehículo o VehicleType enum
 * @returns VehicleType enum o CAR por defecto
 */
const normalizeVehicleType = (type: string | VehicleType | null | undefined): VehicleType => {
  if (!type) return VehicleType.CAR;
  
  // Si ya es un VehicleType enum, retornarlo directamente
  if (Object.values(VehicleType).includes(type as VehicleType)) {
    return type as VehicleType;
  }
  
  const normalized = String(type).toLowerCase();
  if (normalized === 'motorcycle') return VehicleType.MOTORCYCLE;
  if (normalized === 'car') return VehicleType.CAR;
  if (normalized === 'truck') return VehicleType.TRUCK;
  if (normalized === 'bus') return VehicleType.BUS;
  
  return VehicleType.CAR; // Default
};

/**
 * Header component that displays entity information (vehicle or property)
 *
 * @param props - Component props
 * @returns Header with entity details
 *
 * @example
 * ```tsx
 * <ValidityDetailHeader
 *   entity="vehicle"
 *   vehicleData={vehicleData}
 *   propertyData={null}
 *   vehicleHeader={vehicleHeader}
 *   entityId="123"
 * />
 * ```
 */
export const ValidityDetailHeader: React.FC<ValidityDetailHeaderProps> = ({
  entity,
  vehicleData,
  propertyData,
  vehicleHeader,
  propertyHeader,
  entityId,
}) => {
  // Render property content
  if (entity === 'property') {
    if (propertyData) {
      return (
        <>
          <CardValidities.PropertyHeader
            property={{
              propertyName: propertyData.propertyName,
              image: propertyData.image,
            }}
            variant="lista"
          />
          <EntitySummary.Property property={propertyData} />
        </>
      );
    }

    if (propertyHeader) {
      return (
        <>
          <CardValidities.PropertyHeader
            property={{
              propertyName: propertyHeader.propertyName,
              image: '/imgs/house_3d.png',
            }}
            variant="lista"
          />
          <EntitySummary.Property
            property={{
              id: entityId,
              propertyName: propertyHeader.propertyName,
              image: '/imgs/house_3d.png',
              validities: [],
              meta: propertyHeader.meta,
            }}
          />
        </>
      );
    }

    return null;
  }

  // Render vehicle content
  if (vehicleData) {
    return (
      <>
        <CardValidities.VehiclesHeader
          vehicle={{
            plate: vehicleData.plate,
            image: vehicleData.image,
            type: vehicleData.type,
          }}
          variant="lista"
        />
        <EntitySummary.Vehicle vehicle={vehicleData} />
      </>
    );
  }

  if (vehicleHeader) {
    const normalizedType = normalizeVehicleType(vehicleHeader.type);
    return (
      <>
        <CardValidities.VehiclesHeader
          vehicle={{
            plate: vehicleHeader.plate,
            image: vehicleHeader.image,
            type: normalizedType,
          }}
          variant="lista"
        />
        <EntitySummary.Vehicle
          vehicle={{
            id: entityId,
            plate: vehicleHeader.plate,
            image: vehicleHeader.image,
            type: normalizedType,
            validities: [],
            meta: vehicleHeader.meta,
          }}
        />
      </>
    );
  }

  return null;
};

export default ValidityDetailHeader;

