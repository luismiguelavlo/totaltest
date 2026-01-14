import { MunicipalValidityInfo } from '@/core/entities/vehicle.entity';
import { ValidityCacheEntry } from '@/utils/validityCache';
import { getDepartamentalInformation } from '@/helpers/departamental-information';
import { mapMunicipalValiditiesToMunicipalInformation } from '@/infraestructure/mappers/municipal-validity-mapper';

/**
 * Crea una entrada de cache para vigencias municipales
 * @param municipalValidities - Array de vigencias municipales pendientes
 * @param plate - Placa del vehículo
 * @param departmentName - Nombre del departamento
 * @returns Entrada de cache o null si no hay vigencias o información de departamento
 */
export const createMunicipalValidityCacheEntry = (
  municipalValidities: MunicipalValidityInfo[],
  plate: string,
  departmentName: string,
  debtYears?: number[]
): ValidityCacheEntry | null => {
  if (!municipalValidities || municipalValidities.length === 0 || !departmentName) {
    return null;
  }

  const deptInfo = getDepartamentalInformation(departmentName.toLowerCase());
  if (!deptInfo) {
    return null;
  }

  const municipalInformation = mapMunicipalValiditiesToMunicipalInformation(municipalValidities);
  const totalAmount = municipalInformation.reduce(
    (sum, info) => sum + info.totalTransit + info.totalConsortium + info.transitSystem,
    0
  );
  const hasDebts = totalAmount > 0;

  // Extraer años de vigencia de las vigencias municipales si no se proporcionaron
  const extractedDebtYears =
    debtYears ||
    municipalValidities
      .map((v) => v.validity)
      .filter((year): year is number => typeof year === 'number' && year > 1900 && year < 2100)
      .sort((a, b) => b - a);

  return {
    validities: {
      departmentalInformation: [],
      municipalInformation,
    },
    deptInfo,
    plate,
    department: departmentName,
    totalAmount,
    hasDebts,
    cachedAt: Date.now(),
    debtYears: extractedDebtYears.length > 0 ? extractedDebtYears : undefined,
  };
};

/**
 * Crea una entrada de cache solo con años de vigencia (cuando hay deudas pero no municipalValidities)
 * @param plate - Placa del vehículo
 * @param departmentName - Nombre del departamento
 * @param debtYears - Años de vigencia de las deudas
 * @param totalAmount - Monto total de las deudas
 * @returns Entrada de cache o null si no hay información de departamento
 */
export const createDebtYearsCacheEntry = (
  plate: string,
  departmentName: string,
  debtYears: number[],
  totalAmount: number
): ValidityCacheEntry | null => {
  if (!departmentName || !debtYears || debtYears.length === 0) {
    return null;
  }

  const deptInfo = getDepartamentalInformation(departmentName.toLowerCase());
  if (!deptInfo) {
    return null;
  }

  const sortedDebtYears = debtYears.toSorted((a, b) => b - a);

  return {
    validities: {
      departmentalInformation: [],
      municipalInformation: [],
    },
    deptInfo,
    plate,
    department: departmentName,
    totalAmount,
    hasDebts: totalAmount > 0,
    cachedAt: Date.now(),
    debtYears: sortedDebtYears,
  };
};

/**
 * Crea una entrada de cache para "Paz y Salvo" (sin deudas pendientes)
 * @param plate - Placa del vehículo
 * @param departmentName - Nombre del departamento
 * @returns Entrada de cache o null si no hay información de departamento
 */
export const createPazYSalvoCacheEntry = (plate: string, departmentName: string): ValidityCacheEntry | null => {
  if (!departmentName) {
    return null;
  }

  const deptInfo = getDepartamentalInformation(departmentName.toLowerCase());
  if (!deptInfo) {
    return null;
  }

  return {
    validities: {
      departmentalInformation: [],
      municipalInformation: [],
    },
    deptInfo,
    plate,
    department: departmentName,
    totalAmount: 0,
    hasDebts: false,
    cachedAt: Date.now(),
  };
};
