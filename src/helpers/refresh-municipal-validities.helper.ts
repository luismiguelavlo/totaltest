/**
 * Helper para refrescar valididades municipales después del pago
 *
 * Este helper se encarga de:
 * 1. Limpiar el cache de valididades municipales para las placas pagadas
 * 2. Consultar la API de tránsito para obtener el estado actualizado
 * 3. Actualizar el cache con la nueva información (Paz y Salvo si corresponde)
 */

import { searchTransitDebtAction } from '@/actions/transit/search-transit-debt.action';
import { buildValidityCacheKey, clearValidityCache, setCachedValidity } from '@/utils/validityCache';
import {
  createPazYSalvoCacheEntry,
  createMunicipalValidityCacheEntry,
} from '@/helpers/municipal-validity-cache.helper';
import { getDepartamentalInformation } from '@/helpers/departamental-information';
import { mapVehicleInfoByPlateDTOToEntity } from '@/infraestructure/mappers/vehicle-info-by-plate.mappers';
import type { VehicleInfoByPlateDTO } from '@/infraestructure/interfaces/vehicle-info-by-plate.interface';
import { logger } from '@/utils/logger';
import type { MunicipalValidityInfo } from '@/core/entities/vehicle.entity';

export interface PaidVehicleInfo {
  plate: string;
  department: string;
  municipality?: string;
}

/**
 * Extrae los años de deuda de las vigencias municipales
 * @param vehicleInfo - Información del vehículo con vigencias municipales
 * @param municipalValidities - Array de vigencias municipales
 * @returns Array de años de deuda ordenados de mayor a menor
 */
const extractDebtYears = (
  vehicleInfo: ReturnType<typeof mapVehicleInfoByPlateDTOToEntity>,
  municipalValidities: MunicipalValidityInfo[]
): number[] => {
  if (vehicleInfo.debtYears) {
    return vehicleInfo.debtYears;
  }

  return municipalValidities
    .map((v) => v.validity)
    .filter((year): year is number => typeof year === 'number' && year > 1900 && year < 2100)
    .sort((a, b) => b - a);
};

/**
 * Procesa y actualiza el cache cuando no hay deudas (Paz y Salvo)
 * @param plate - Placa del vehículo
 * @param department - Departamento
 * @param cacheKey - Clave del cache
 */
const processPazYSalvo = (plate: string, department: string, cacheKey: string | null): void => {
  const pazYSalvoEntry = createPazYSalvoCacheEntry(plate, department);
  if (pazYSalvoEntry && cacheKey) {
    setCachedValidity(cacheKey, pazYSalvoEntry);
  }
};

/**
 * Procesa y actualiza el cache cuando hay deudas municipales
 * @param municipalValidities - Array de vigencias municipales
 * @param plate - Placa del vehículo
 * @param department - Departamento
 * @param vehicleInfo - Información del vehículo mapeada
 * @param cacheKey - Clave del cache
 */
const processMunicipalDebts = (
  municipalValidities: MunicipalValidityInfo[],
  plate: string,
  department: string,
  vehicleInfo: ReturnType<typeof mapVehicleInfoByPlateDTOToEntity>,
  cacheKey: string | null
): void => {
  const debtYears = extractDebtYears(vehicleInfo, municipalValidities);
  const cacheEntry = createMunicipalValidityCacheEntry(
    municipalValidities,
    plate,
    department,
    debtYears.length > 0 ? debtYears : undefined
  );

  if (cacheEntry && cacheKey) {
    setCachedValidity(cacheKey, cacheEntry);
  }
};

/**
 * Refresca las valididades municipales para una placa específica
 * @param vehicleInfo - Información del vehículo pagado
 * @returns Promise que se resuelve cuando se completa la actualización
 */
export const refreshMunicipalValidity = async (vehicleInfo: PaidVehicleInfo): Promise<void> => {
  const { plate, department, municipality } = vehicleInfo;

  if (!plate || !department) {
    // Faltan datos requeridos
    return;
  }

  // 1. Limpiar el cache existente para esta placa/departamento
  const cacheKey = buildValidityCacheKey({
    plate,
    department,
    title: 'Tran. Municipal',
  });

  if (cacheKey) {
    clearValidityCache(cacheKey);
  }

  // 2. Consultar la API de tránsito para obtener el estado actualizado
  if (!municipality) {
    return;
  }

  try {
    const result = await searchTransitDebtAction({
      plate,
      municipio: municipality,
    });

    if (!result.success || !result.data) {
      return;
    }

    const transitDebt = result.data;
    const deptInfo = getDepartamentalInformation(department.toLowerCase());

    if (!deptInfo) {
      return;
    }

    // 3. Procesar el resultado y actualizar el cache
    // Usar el DTO raw directamente ya que tiene la estructura correcta
    const vehicleInfoDTO: VehicleInfoByPlateDTO = transitDebt.raw as VehicleInfoByPlateDTO;
    const mappedVehicleInfo = mapVehicleInfoByPlateDTOToEntity(vehicleInfoDTO);
    const municipalValidities = mappedVehicleInfo.municipalValidities ?? [];

    if (municipalValidities.length === 0 || transitDebt.totalAmount === 0) {
      // ✨ No hay deudas: crear entrada "Paz y Salvo"
      processPazYSalvo(plate, department, cacheKey);
    } else {
      // ✨ Hay deudas: actualizar con la información de las deudas
      processMunicipalDebts(municipalValidities, plate, department, mappedVehicleInfo, cacheKey);
    }
  } catch (error) {
    logger.error('Error al refrescar valididad municipal', error, {
      component: 'refreshMunicipalValidity',
      action: 'refresh',
      plate,
      department,
      municipality,
    });
  }
};

/**
 * Refresca las valididades municipales para múltiples vehículos
 * @param vehiclesInfo - Array de información de vehículos pagados
 * @returns Promise que se resuelve cuando se completan todas las actualizaciones
 */
export const refreshMunicipalValidities = async (vehiclesInfo: PaidVehicleInfo[]): Promise<void> => {
  if (!vehiclesInfo || vehiclesInfo.length === 0) {
    return;
  }

  // Procesar en paralelo (con límite de concurrencia para no sobrecargar la API)
  const BATCH_SIZE = 3;
  for (let i = 0; i < vehiclesInfo.length; i += BATCH_SIZE) {
    const batch = vehiclesInfo.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map((vehicle) => refreshMunicipalValidity(vehicle)));
  }
};
