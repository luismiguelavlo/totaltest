import { VehicleType } from "@/app/(auth)/_components/shared/vehicle.types";

/**
 * Constantes y mapeos para el componente ValidityCalendar
 */

const REMINDER_TYPE_TITLES: Record<string, string> = {
  SOAT: "SOAT",
  TECNICOMECANICO: "Técnico Mecánico",
  IMPUESTO_DEPARTAMENTAL: "Impuesto Departamental",
  TRANSPORTE_MUNICIPAL: "Tran. Municipal",
} as const;

export const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const VEHICLE_TYPE_IMAGES: Record<VehicleType, string> = {
  [VehicleType.MOTORCYCLE]: "/imgs/Motocicleta.svg",
  [VehicleType.TRUCK]: "/imgs/Camion.svg",
  [VehicleType.BUS]: "/imgs/Bus.svg",
  [VehicleType.CAR]: "/imgs/Carro.svg",
} as const;

export const DEFAULT_PROPERTY_IMAGE = "/imgs/house_3d.png";

/**
 * Mapea vehicleType string a VehicleType enum
 */
export const mapVehicleTypeStringToEnum = (vehicleType: string): VehicleType => {
  const normalized = vehicleType.toLowerCase();
  if (normalized === "motorcycle") return VehicleType.MOTORCYCLE;
  if (normalized === "car") return VehicleType.CAR;
  if (normalized === "truck") return VehicleType.TRUCK;
  if (normalized === "bus") return VehicleType.BUS;
  return VehicleType.CAR; // Default
};

/**
 * Obtiene la imagen del vehículo según su tipo
 */
export const getVehicleImage = (vehicleType: VehicleType): string => {
  return VEHICLE_TYPE_IMAGES[vehicleType] ?? VEHICLE_TYPE_IMAGES[VehicleType.CAR];
};

/**
 * Mapea el tipo de reminder a título legible
 */
export const mapReminderTypeToTitle = (type: string): string => {
  return REMINDER_TYPE_TITLES[type] ?? type;
};

