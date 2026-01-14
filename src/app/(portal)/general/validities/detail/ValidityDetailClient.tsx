"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import ValidityDetail from "@/app/(portal)/_components/validity-detail/ValidityDetail";
import { useVehicles, useImmovables, usePropertyIcons } from "@/hooks";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";

interface ValidityDetailClientProps {}

const ValidityDetailClient: React.FC<ValidityDetailClientProps> = () => {
  const search = useSearchParams();
  const title = (search.get("title") ?? "SOAT").trim();
  const entity = (search.get("entity") ?? 'vehicle') as 'vehicle' | 'property';
  const id = search.get('id') ?? '';
  const validityId = search.get('validityId') ?? '';

  const { vehicles } = useVehicles();
  const { items: immovables } = useImmovables();
  const { getIcon } = usePropertyIcons();

  // Helper: Determinar el status de una validez basado en la fecha
  const getValidityStatus = (dueDate: Date | undefined): 'active' | 'expired' | 'no-date' => {
    if (!dueDate) {
      return 'no-date';
    }
    const dueDateTimestamp = new Date(dueDate).getTime();
    const nowTimestamp = Date.now();
    return dueDateTimestamp < nowTimestamp ? 'expired' : 'active';
  };

  const vehicle = entity === 'vehicle' ? vehicles.find(v => v.id === id) : undefined;
  const immovable = entity === 'property' ? immovables.find(i => i.id === id) : undefined;
  
  // Mapear immovable a formato PropertyData para obtener validity
  const property = immovable ? {
    id: immovable.id,
    propertyName: immovable.name,
      image: getIcon(immovable.id) ?? "/imgs/house_3d.png",
    validities: immovable.reminders.map(r => ({
      id: r.id,
      title: r.serviceType?.name ?? 'Servicio',
      date: r.dueDate ? r.dueDate.toISOString().slice(0, 10) : '',
      status: getValidityStatus(r.dueDate ?? undefined),
      type: 'property' as const,
    })),
    meta: {
      department: immovable.department,
      city: immovable.city,
      address: immovable.address,
      immovableType: immovable.immovableType,
    }
  } : undefined;

  const validity = entity === 'vehicle'
    ? vehicle?.validities.find(v => v.id === validityId)
    : property?.validities.find(v => v.id === validityId);

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en ValidityDetailClient", error, {
          component: "ValidityDetailClient",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
      <ValidityDetail
        title={title}
        entity={entity}
        vehicleHeader={vehicle ? { plate: vehicle.plate, image: vehicle.image, type: (vehicle as any).type, meta: vehicle.meta } : undefined}
        propertyHeader={property ? { propertyName: property.propertyName, meta: property.meta } : undefined}
        validityDate={validity?.date ?? null}
      />
    </ErrorBoundary>
  );
};

export default ValidityDetailClient;

