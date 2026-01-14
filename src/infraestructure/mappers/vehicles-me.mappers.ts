import {
  UserVehicle,
  UserVehiclesResponse,
  EmbeddedDepartment,
  EmbeddedMunicipality,
  VehicleDebt,
  PaginationMetadata,
} from '@/core/entities/vehicle.entity';
import {
  UserVehicleDTO,
  UserVehiclesResponseDTO,
  EmbeddedDepartmentDTO,
  EmbeddedMunicipalityDTO,
  VehicleDebtDTO,
  PaginationMetadataDTO,
} from '@/infraestructure/interfaces/vehicles-me-response.interface';
import { VehicleData, ValidityData } from '@/types/validity.types';
import { VehicleType } from '@/app/(auth)/_components/shared/vehicle.types';
import { getCachedValidity, buildValidityCacheKey } from '@/utils/validityCache';

/**
 * Mapea un DTO de departamento embebido a la entidad de dominio
 */
export const mapEmbeddedDepartmentDTOToEntity = (dto: EmbeddedDepartmentDTO | null): EmbeddedDepartment | null => {
  if (!dto) return null;
  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
  };
};

/**
 * Mapea un DTO de municipio embebido a la entidad de dominio
 */
export const mapEmbeddedMunicipalityDTOToEntity = (
  dto: EmbeddedMunicipalityDTO | null
): EmbeddedMunicipality | null => {
  if (!dto) return null;
  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
    departmentId: dto.departmentId,
  };
};

/**
 * Mapea un DTO de deuda a la entidad de dominio
 */
export const mapVehicleDebtDTOToEntity = (dto: VehicleDebtDTO): VehicleDebt => ({
  debtType: dto.debtType,
  startDate: dto.startDate,
  endDate: dto.endDate,
  hasPaid: dto.hasPaid,
  paidDate: dto.paidDate,
  notes: dto.notes,
});

/**
 * Mapea un DTO de vehículo del usuario a la entidad de dominio
 */
export const mapUserVehicleDTOToEntity = (dto: UserVehicleDTO): UserVehicle => ({
  id: dto.id,
  plate: dto.plate,
  vehicleType: dto.vehicleType,
  brand: dto.brand,
  model: dto.model,
  year: dto.year,
  displacement: dto.displacement,
  brandName: dto.brandName,
  className: dto.className,
  bodyName: dto.bodyName,
  department: mapEmbeddedDepartmentDTOToEntity(dto.department),
  municipality: mapEmbeddedMunicipalityDTOToEntity(dto.municipality),
  debts: dto.debts.map(mapVehicleDebtDTOToEntity),
  soatExpiration: dto.soatExpiration ?? null,
  technicalInspectionExpiration: dto.technicalInspectionExpiration ?? null,
  createdAt: dto.createdAt,
  updatedAt: dto.updatedAt,
});

/**
 * Mapea metadata de paginación DTO a entidad
 */
const mapPaginationMetadataDTOToEntity = (dto: PaginationMetadataDTO | undefined): PaginationMetadata | undefined => {
  if (!dto) return undefined;
  return {
    total: dto.total,
    page: dto.page,
    limit: dto.limit,
    totalPages: dto.totalPages,
    hasNext: dto.hasNext,
    hasPrev: dto.hasPrev,
  };
};

/**
 * Mapea la respuesta completa de vehículos del usuario a la entidad de dominio
 */
export const mapUserVehiclesResponseDTOToEntity = (dto: UserVehiclesResponseDTO): UserVehiclesResponse => ({
  status: {
    code: dto.status?.code ?? 0,
    message: dto.status?.message ?? '',
  },
  data: {
    vehicles: dto.data?.vehicles?.map(mapUserVehicleDTOToEntity) ?? [],
    total: dto.data?.total ?? 0,
    pagination: mapPaginationMetadataDTOToEntity(dto.data?.pagination),
  },
});

/**
 * Mapea vehicleType de string a VehicleType del componente
 */
const mapVehicleTypeStringToComponentType = (vehicleType: string): VehicleType => {
  const normalized = vehicleType.toLowerCase();
  if (normalized === 'motorcycle') return VehicleType.MOTORCYCLE;
  if (normalized === 'car') return VehicleType.CAR;
  if (normalized === 'truck') return VehicleType.TRUCK;
  if (normalized === 'bus') return VehicleType.BUS;
  return VehicleType.CAR; // Default
};

/**
 * Obtiene la imagen del vehículo según su tipo
 */
const getVehicleImage = (vehicleType: VehicleType): string => {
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
 * Mapea el tipo de deuda a un título de validez
 */
const mapDebtTypeToTitle = (debtType: string): string => {
  const normalized = debtType.toUpperCase();
  if (normalized === 'SOAT') return 'SOAT';
  if (normalized === 'TECNICOMECANICO') return 'Tec. Mecánico';
  if (normalized === 'TRAN' || normalized.includes('TRAN')) return 'Tran. Municipal';
  if (normalized === 'MUNICIPAL' || normalized.includes('MUNICIPAL')) return 'Tran. Municipal';
  if (normalized === 'IMP_MUNICIPAL' || normalized === 'IMPMUNICIPAL') return 'Tran. Municipal';
  if (normalized.includes('DEPARTAMENTAL') || (normalized.includes('IMP') && !normalized.includes('MUNICIPAL')))
    return 'Imp. Departamental';
  return debtType; // Fallback al tipo original
};

/**
 * Obtiene la fecha para una validez según el tipo de deuda
 *
 * @param debtType - Tipo de deuda
 * @param endDate - Fecha de fin de la deuda (si existe)
 * @param debtYears - Años de vigencia de las deudas municipales (opcional)
 * @returns Fecha formateada o string vacío para "añadir fecha", o "Vig" + años para Tran. Municipal
 */
const getValidityDate = (debtType: string, endDate: string | null, debtYears?: number[]): string => {
  const normalized = debtType.toUpperCase();

  // Si hay endDate, usarla (prioridad sobre reglas por defecto)
  if (endDate) {
    const date = endDate.split('T')[0]; // Extraer solo la fecha (YYYY-MM-DD)
    return date;
  }

  // Si no hay endDate, aplicar reglas por defecto:

  // SOAT y TECNICOMECANICO: "añadir fecha" (string vacío) cuando no hay endDate
  if (normalized === 'SOAT' || normalized === 'TECNICOMECANICO') {
    return '';
  }

  // TRAN y Municipal: usar años de vigencia si están disponibles, sino "Paz y Salvo"
  if (
    normalized === 'TRAN' ||
    normalized.includes('TRAN') ||
    normalized === 'MUNICIPAL' ||
    normalized.includes('MUNICIPAL')
  ) {
    if (debtYears && debtYears.length > 0) {
      // Formatear solo los años separados por comas (ej: "2025, 2024, 2023")
      // El componente ValidityDate agregará "Vig." automáticamente
      const yearsStr = debtYears.join(', ');
      return yearsStr;
    }
    // Si no hay deudas, retornar "Paz y Salvo" (el componente ValidityDate lo formateará como "Vig. Paz y Salvo")
    return 'Paz y Salvo';
  }

  // imp.departamental: "añadir fecha" (string vacío) cuando no hay endDate
  if (normalized.includes('DEPARTAMENTAL') || normalized.includes('IMP')) {
    return '';
  }

  return '';
};

/**
 * Determina el status de una validez según la fecha
 */
const getValidityStatus = (date: string): 'active' | 'expired' | 'no-date' | 'pending' => {
  if (!date) return 'no-date';

  const validityDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  validityDate.setHours(0, 0, 0, 0);

  if (validityDate < today) return 'expired';
  return 'active';
};

/**
 * Mapea las deudas de un vehículo a validities
 * Siempre incluye las 4 validities estándar: SOAT, Tec. Mecánico, Tran. Municipal, Imp. Departamental
 *
 * Prioriza los campos directos del vehículo (soatExpiration, technicalInspectionExpiration)
 * sobre los debts cuando están disponibles
 */
const mapDebtsToValidities = (
  debts: VehicleDebt[],
  vehicleId: string,
  soatExpiration?: string | null,
  technicalInspectionExpiration?: string | null,
  debtYears?: number[]
): ValidityData[] => {
  // Validities estándar que siempre deben aparecer
  const standardValidities: Array<{ title: string; debtType: string }> = [
    { title: 'SOAT', debtType: 'SOAT' },
    { title: 'Tec. Mecánico', debtType: 'TECNICOMECANICO' },
    { title: 'Tran. Municipal', debtType: 'TRAN' },
    { title: 'Imp. Departamental', debtType: 'IMP_DEPARTAMENTAL' },
  ];

  // Crear un mapa de debts por tipo para buscar datos reales
  // Mapear también variantes de tipos de deuda (ej: IMP_MUNICIPAL -> TRAN)
  const debtsByType = new Map<string, VehicleDebt>();
  debts.forEach((debt) => {
    const normalized = debt.debtType.toUpperCase();
    debtsByType.set(normalized, debt);

    // Mapear IMP_MUNICIPAL a TRAN para búsqueda
    if (normalized === 'IMP_MUNICIPAL' || normalized === 'IMPMUNICIPAL') {
      debtsByType.set('TRAN', debt);
      debtsByType.set('MUNICIPAL', debt);
    }
    // Mapear TRAN y MUNICIPAL a IMP_MUNICIPAL para búsqueda inversa
    if (normalized === 'TRAN' || normalized === 'MUNICIPAL') {
      debtsByType.set('IMP_MUNICIPAL', debt);
    }
  });

  // Mapear validities estándar, usando datos reales si existen
  return standardValidities.map((standard, index) => {
    const normalizedDebtType = standard.debtType.toUpperCase();
    let date = '';

    // Priorizar campos directos del vehículo para SOAT y Tec. Mecánico (si existen)
    if (normalizedDebtType === 'SOAT' && soatExpiration) {
      // Convertir ISO date string a YYYY-MM-DD
      date = soatExpiration.split('T')[0];
    } else if (normalizedDebtType === 'TECNICOMECANICO' && technicalInspectionExpiration) {
      // Convertir ISO date string a YYYY-MM-DD
      date = technicalInspectionExpiration.split('T')[0];
    } else if (normalizedDebtType === 'TRAN') {
      // Para Tran. Municipal, NO usar debts del backend
      // Usar SOLO la información del cache de la API de tránsito (debtYears)
      // Si hay debtYears, mostrar "2025, 2024, 2023" (sin "Vig")
      // Si no hay debtYears, mostrar "Paz y Salvo"
      date = getValidityDate(standard.debtType, null, debtYears);
    } else {
      // Para otros tipos (Imp. Departamental), buscar en debts del backend
      const realDebt = debtsByType.get(normalizedDebtType);

      if (realDebt?.endDate) {
        // Usar el endDate del debt directamente
        date = getValidityDate(standard.debtType, realDebt.endDate);
      } else {
        // Si no hay deuda real o no tiene endDate, usar las reglas por defecto
        date = getValidityDate(standard.debtType, null);
      }
    }

    // Para Tran. Municipal, determinar el status basado en si hay deudas
    let status: 'active' | 'expired' | 'no-date' | 'pending' | 'warning';
    if (normalizedDebtType === 'TRAN') {
      // Si hay debtYears, significa que hay deudas pendientes → status 'expired' (rojo)
      if (debtYears && debtYears.length > 0) {
        status = 'expired';
      } else {
        // Si no hay debtYears, es Paz y Salvo → status 'active' (verde)
        status = 'active';
      }
    } else {
      // Para otros tipos, usar la lógica normal basada en la fecha
      status = getValidityStatus(date);
    }

    return {
      id: `debt-${vehicleId}-${standard.debtType}-${index}`,
      title: standard.title,
      date,
      status,
      type: 'vehicle',
    };
  });
};

/**
 * Mapea un UserVehicle a VehicleData para Redux
 */
export const mapUserVehicleToVehicleData = (userVehicle: UserVehicle): VehicleData => {
  const vehicleType = mapVehicleTypeStringToComponentType(userVehicle.vehicleType);
  const image = getVehicleImage(vehicleType);

  // Buscar debtYears en el cache si está disponible
  let debtYears: number[] | undefined;
  if (userVehicle.plate && userVehicle.department?.name) {
    const cacheKey = buildValidityCacheKey({
      plate: userVehicle.plate,
      department: userVehicle.department.name,
      title: 'Tran. Municipal',
    });

    if (cacheKey) {
      const cachedEntry = getCachedValidity(cacheKey);

      if (cachedEntry?.debtYears && cachedEntry.debtYears.length > 0) {
        debtYears = cachedEntry.debtYears;
      }
    }
  }

  // Construir validities desde debts reales y campos directos (siempre incluye las 4 estándar)
  // Prioriza soatExpiration y technicalInspectionExpiration cuando están disponibles
  const validities = mapDebtsToValidities(
    userVehicle.debts,
    userVehicle.id,
    userVehicle.soatExpiration,
    userVehicle.technicalInspectionExpiration,
    debtYears
  );

  const mappedVehicle = {
    id: userVehicle.id,
    type: vehicleType,
    image,
    plate: userVehicle.plate,
    validities,
    meta: {
      department: userVehicle.department?.name,
      city: userVehicle.municipality?.name,
      make: userVehicle.brandName ?? userVehicle.brand,
      year: String(userVehicle.year),
      kind: userVehicle.className ?? undefined,
      cc: userVehicle.displacement ? String(userVehicle.displacement) : undefined,
    },
  };

  return mappedVehicle;
};
