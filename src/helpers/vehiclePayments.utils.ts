import { VehicleType } from '@/app/(auth)/_components/shared/vehicle.types';
import { VehicleData } from '@/types/validity.types';
import { CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { Department } from '@/core/entities/location.entity';
import { buildValidityCacheKey, getCachedValidity, ValidityCacheEntry } from '@/utils/validityCache';

/**
 * Mapea el string del tipo de vehículo al enum `VehicleType` usado en la UI.
 */
export const mapVehicleTypeStringToComponentType = (vehicleType: string): VehicleType => {
  const normalized = vehicleType.toLowerCase();
  if (normalized === 'motorcycle') return VehicleType.MOTORCYCLE;
  if (normalized === 'car') return VehicleType.CAR;
  if (normalized === 'truck') return VehicleType.TRUCK;
  if (normalized === 'bus') return VehicleType.BUS;
  return VehicleType.CAR; // Default
};

/**
 * Devuelve la ruta de la imagen correspondiente al tipo de vehículo.
 */
export const getVehicleImage = (vehicleType: VehicleType): string => {
  switch (vehicleType) {
    case VehicleType.MOTORCYCLE:
      return '/imgs/Motocicleta.svg';
    case VehicleType.TRUCK:
      return '/imgs/Camion.svg';
    case VehicleType.BUS:
      return '/imgs/Bus.svg';
    case VehicleType.CAR:
    default:
      return '/imgs/Carro.svg';
  }
};

/**
 * Obtiene el nombre del departamento a partir de su id.
 */
export const getDepartmentNameById = (departmentId: number, departments: Department[]): string | null => {
  const department = departments.find((d) => d.id === departmentId);
  return department?.name ?? null;
};

/**
 * Genera una clave única para almacenar deudas efímeras en memoria.
 */
export const getEphemeralDebtKey = (plate: string, department: string): string => {
  return `ephemeral-${plate}-${department}`;
};

/**
 * Genera un valor aleatorio criptográficamente seguro.
 * Usa crypto.getRandomValues() para cumplir con estándares de seguridad.
 *
 * @param length - Longitud del valor aleatorio en bytes (default: 9)
 * @returns String aleatorio en base36
 */
const getSecureRandomString = (length: number = 9): string => {
  // Usar crypto.getRandomValues() que es criptográficamente seguro
  const globalWindow = globalThis?.window;
  const crypto = globalWindow?.crypto ?? (globalWindow as any)?.msCrypto;

  if (crypto?.getRandomValues) {
    // Generar bytes aleatorios seguros
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);

    // Convertir a string base36 (similar a Math.random().toString(36))
    return Array.from(array)
      .map((byte) => byte.toString(36))
      .join('')
      .substring(0, length);
  }

  // Fallback solo si crypto no está disponible (no debería pasar en navegadores modernos)
  // En este caso, lanzamos un error en lugar de usar Math.random()
  throw new Error('crypto.getRandomValues is not available');
};

/**
 * Mapea un `CreateVehicleInput` a `VehicleData` para usar en la UI de pagos.
 */
export const mapCreateInputToVehicleData = (
  createInput: CreateVehicleInput,
  departmentName?: string,
  municipalityName?: string
): VehicleData => {
  const vehicleType = mapVehicleTypeStringToComponentType(createInput.vehicleType ?? 'car');
  const image = getVehicleImage(vehicleType);

  return {
    // Usa crypto.getRandomValues() para generar IDs efímeros de forma criptográficamente segura
    id: `ephemeral-${Date.now()}-${getSecureRandomString(9)}`,
    type: vehicleType,
    image,
    plate: createInput.plate ?? '',
    validities: [], // Se inicializa después con `buildDefaultVehicleValidities` en capa de presentación
    meta: {
      make: createInput.Brand_name,
      year: createInput.model ? String(createInput.model) : undefined,
      kind: createInput.class_name,
      cc: createInput.displacement ? String(createInput.displacement) : undefined,
      department: departmentName,
      city: municipalityName, // ✨ Agregar nombre del municipio
    },
  };
};

/**
 * Obtiene una entrada de cache de validez teniendo en cuenta si el vehículo es efímero.
 *
 * - Si es efímero, busca primero en `ephemeralDebts`.
 * - Si no es efímero, consulta el cache persistente (`validityCache`).
 */
export const getCachedValidityEntry = (
  plate: string | undefined,
  department: string | undefined,
  title: string | undefined,
  options?: {
    ephemeralDebts?: Map<string, ValidityCacheEntry>;
    isEphemeral?: boolean;
  }
): ValidityCacheEntry | null => {
  if (!plate || !department || !title) {
    return null;
  }

  const { ephemeralDebts, isEphemeral } = options ?? {};

  if (isEphemeral && ephemeralDebts) {
    const ephemeralKey = getEphemeralDebtKey(plate, department);
    const ephemeralDebt = ephemeralDebts.get(ephemeralKey);
    if (ephemeralDebt) {
      return ephemeralDebt;
    }
    // Si no está en estado local, no se consulta el cache persistente
    return null;
  }

  const key = buildValidityCacheKey({ plate, department, title });
  if (!key) {
    return null;
  }

  return getCachedValidity(key);
};
