import { useMemo } from "react";
import { PropertyData, ValidityData } from "@/types/validity.types";
import { ImmovableWithReminders } from "@/core/entities/immovable.entity";
import { PaymentCalendar } from "@/core/entities/payment-calendar.entity";
import { formatDateToYYYYMMDD, computeDays, shouldShowWarning } from "@/utils/validities";
import { useAlerts } from "@/hooks";
import {
  mapVehicleTypeStringToEnum,
  getVehicleImage,
  mapReminderTypeToTitle,
  DEFAULT_PROPERTY_IMAGE,
} from "../constants";
import { VehicleType } from "@/app/(auth)/_components/shared/vehicle.types";

// ===== FUNCIONES AUXILIARES =====

/**
 * Construye el diccionario de nombres de serviceType por ID
 */
const buildServiceTypeNameById = (immovables: ImmovableWithReminders[]): Record<string, string> => {
  const serviceTypeNameById: Record<string, string> = {};
  immovables.forEach((imm) => {
    (imm.reminders ?? []).forEach((rem: any) => {
      const st: any = rem.serviceType;
      if (st?.id && st?.name && !serviceTypeNameById[st.id]) {
        serviceTypeNameById[st.id] = st.name;
      }
    });
  });
  return serviceTypeNameById;
};

/**
 * Obtiene el título del reminder
 */
const getReminderTitle = (reminder: any, serviceTypeNameById: Record<string, string>): string => {
  if (Array.isArray(reminder.serviceType)) {
    return reminder.serviceType.map((s: any) => s?.name).filter(Boolean).join(' / ');
  }
  return reminder.serviceType?.name
    ?? (serviceTypeNameById[reminder.serviceTypeId] ?? 'Servicio');
};

/**
 * Calcula el status de una validez de propiedad
 */
const calculatePropertyValidityStatus = (
  dateStr: string | null,
  title: string
): 'active' | 'expired' | 'no-date' | 'pending' | 'warning' => {
  if (!dateStr) {
    return 'no-date';
  }

  const { status: computedStatus, daysLeft } = computeDays(dateStr);
  if (computedStatus === 'expired') {
    return 'expired';
  }

  if (computedStatus === 'active' && daysLeft !== null) {
    if (shouldShowWarning('property', title, daysLeft)) {
      return 'warning';
    }
    return 'active';
  }

  return 'active';
};

/**
 * Mapea un reminder a ValidityData para propiedades
 */
const mapReminderToPropertyValidity = (
  reminder: any,
  serviceTypeNameById: Record<string, string>
): ValidityData => {
  const title = getReminderTitle(reminder, serviceTypeNameById);
  const dateStr = formatDateToYYYYMMDD(reminder.dueDate);
  const status = calculatePropertyValidityStatus(dateStr, title);

  return {
    id: reminder.id,
    title,
    date: dateStr,
    status,
    type: 'property' as const,
    manual: false,
  };
};

/**
 * Mapea un immovable a PropertyData
 */
const mapImmovableToPropertyData = (
  immovable: ImmovableWithReminders,
  serviceTypeNameById: Record<string, string>,
  getIcon: (id: string) => string | undefined
): PropertyData => {
  const mappedValidities = (immovable.reminders ?? []).map(r => 
    mapReminderToPropertyValidity(r, serviceTypeNameById)
  );
  
  const savedIcon = getIcon(immovable.id);
  return {
    id: immovable.id,
    propertyName: immovable.name,
    image: savedIcon ?? DEFAULT_PROPERTY_IMAGE,
    meta: {
      department: immovable.department,
      city: immovable.city,
      address: immovable.address,
      immovableType: immovable.immovableType,
    },
    validities: mappedValidities,
  };
};

/**
 * Hook para transformar immovables a PropertyData
 */
export const usePropertiesData = (
  immovables: ImmovableWithReminders[],
  getIcon: (id: string) => string | undefined
): PropertyData[] => {
  const { userAlertTypesStatus } = useAlerts();
  
  return useMemo(() => {
    if (!immovables || immovables.length === 0) return [];
    
    const serviceTypeNameById = buildServiceTypeNameById(immovables);
    return immovables.map(i => 
      mapImmovableToPropertyData(i, serviceTypeNameById, getIcon)
    );
  }, [immovables, getIcon, userAlertTypesStatus]);
};

interface VehicleData {
  id: string;
  type: VehicleType;
  image: string;
  plate: string;
  validities: ValidityData[];
  meta?: {
    department?: string;
    city?: string;
    make?: string;
    year?: string;
    kind?: string;
    cc?: string;
  };
}

/**
 * Calcula el status de una validez de vehículo
 */
const calculateVehicleValidityStatus = (
  dateStr: string | null,
  title: string
): 'active' | 'expired' | 'no-date' | 'pending' | 'warning' => {
  if (!dateStr) {
    return 'no-date';
  }

  const { status: computedStatus, daysLeft } = computeDays(dateStr);
  if (computedStatus === 'expired') {
    return 'expired';
  }

  if (computedStatus === 'active' && daysLeft !== null) {
    if (shouldShowWarning('vehicle', title, daysLeft)) {
      return 'warning';
    }
    if (daysLeft <= 7) {
      return 'pending';
    }
    return 'active';
  }

  return 'active';
};

/**
 * Mapea un reminder a ValidityData para vehículos
 */
const mapReminderToVehicleValidity = (
  reminder: any,
  plate: string
): ValidityData => {
  const dateStr = formatDateToYYYYMMDD(reminder.dueDate);
  const title = mapReminderTypeToTitle(reminder.type);
  const status = calculateVehicleValidityStatus(dateStr, title);

  return {
    id: `${reminder.type}-${reminder.dueDate}-${plate}`,
    title,
    date: dateStr,
    status,
    type: 'vehicle' as const,
    manual: false,
  };
};

/**
 * Crea o obtiene un vehículo del mapa
 */
const getOrCreateVehicle = (
  vehiclesMap: Map<string, VehicleData>,
  vehicleGroup: any
): VehicleData => {
  const plate = vehicleGroup.vehicle.plate;
  
  if (!vehiclesMap.has(plate)) {
    const vehicleType = mapVehicleTypeStringToEnum(vehicleGroup.vehicle.vehicleType);
    const image = getVehicleImage(vehicleType);
    
    vehiclesMap.set(plate, {
      id: plate,
      type: vehicleType,
      image,
      plate,
      validities: [],
      meta: {
        department: vehicleGroup.vehicle.department?.name,
        city: vehicleGroup.vehicle.municipality?.name,
        make: vehicleGroup.vehicle.brandName ?? vehicleGroup.vehicle.brand ?? undefined,
        year: vehicleGroup.vehicle.year ? String(vehicleGroup.vehicle.year) : undefined,
        kind: vehicleGroup.vehicle.className ?? undefined,
        cc: vehicleGroup.vehicle.displacement ? String(vehicleGroup.vehicle.displacement) : undefined,
      },
    });
  }

  return vehiclesMap.get(plate)!;
};

/**
 * Procesa los reminders de un grupo de vehículos
 */
const processVehicleGroupReminders = (
  vehicle: VehicleData,
  vehicleGroup: any
): void => {
  vehicleGroup.reminders.forEach((reminder: any) => {
    const validity = mapReminderToVehicleValidity(reminder, vehicle.plate);
    vehicle.validities.push(validity);
  });
};

/**
 * Procesa una entrada del calendario
 */
const processCalendarEntry = (
  entry: any,
  vehiclesMap: Map<string, VehicleData>
): void => {
  entry.vehicles.forEach((vehicleGroup: any) => {
    const vehicle = getOrCreateVehicle(vehiclesMap, vehicleGroup);
    processVehicleGroupReminders(vehicle, vehicleGroup);
  });
};

/**
 * Hook para transformar payment calendar a VehicleData
 */
export const useVehiclesData = (paymentCalendar: PaymentCalendar | null): VehicleData[] => {
  const { userAlertTypesStatus } = useAlerts();
  
  return useMemo(() => {
    if (!paymentCalendar?.calendar) return [];

    const vehiclesMap = new Map<string, VehicleData>();

    paymentCalendar.calendar.forEach((entry) => {
      processCalendarEntry(entry, vehiclesMap);
    });

    return Array.from(vehiclesMap.values());
  }, [paymentCalendar, userAlertTypesStatus]);
};

