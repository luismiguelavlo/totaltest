import {
  VehicleInfoByPlate,
  VehicleOwner,
  VehicleOwnerVehicle,
  VehicleByDocument,
  CreateVehicleInput,
  MunicipalValidityInfo,
} from '@/core/entities/vehicle.entity';
import {
  VehicleInfoByPlateDTO,
  VehicleInfoOwnerDTO,
  VehicleInfoVehicleDTO,
  VehicleDebtDetailDTO,
} from '@/infraestructure/interfaces/vehicle-info-by-plate.interface';
import { mapVehicleByDocumentToCreateInput } from '@/infraestructure/mappers/vehicles-bulk.mappers';
import { Department, Municipality } from '@/core/entities/location.entity';
import {
  findLocationIdsByDaneCodes,
  findDepartmentIdByDaneCode,
  findLocationIdsByName,
  findMunicipalityIdByName,
} from '@/helpers/vehicle-location.helper';

/**
 * Mapea el DTO del vehículo de la nueva estructura a VehicleOwnerVehicle
 *
 * @param dto - DTO del vehículo desde la API
 * @param rootMunicipio - Municipio del nivel raíz de la respuesta (puede ser más confiable)
 * @returns VehicleOwnerVehicle mapeado
 */
const mapVehicleDTO = (dto: VehicleInfoVehicleDTO, rootMunicipio?: string): VehicleOwnerVehicle => {
  // Convertir modelo de string a number si es posible
  const model = dto.modelo ? Number.parseInt(dto.modelo, 10) : new Date().getFullYear();

  // Priorizar municipio del vehículo si está disponible, sino usar el del nivel raíz
  // El municipio del vehículo es más específico y confiable
  const municipalityName = dto.municipio?.trim() ?? rootMunicipio?.trim() ?? undefined;

  return {
    plate: dto.placa ?? '',
    model: Number.isNaN(model) ? new Date().getFullYear() : model,
    displacement: undefined,
    brandName: dto.marca ?? undefined,
    lineName: dto.linea ?? undefined,
    className: undefined,
    bodyName: undefined,
    capacity: undefined,
    axes: undefined,
    departmentCode: undefined,
    departmentName: dto.departamento?.trim() ?? undefined,
    municipalityCode: undefined,
    municipalityName: municipalityName,
  };
};

/**
 * Mapea el DTO del propietario de la nueva estructura a VehicleOwner
 *
 * @param dto - DTO del propietario desde la API
 * @param vehicleDto - DTO del vehículo (opcional, puede venir en el nivel raíz)
 * @param rootMunicipio - Municipio del nivel raíz de la respuesta
 * @returns VehicleOwner mapeado
 */
const mapOwnerDTO = (
  dto: VehicleInfoOwnerDTO,
  vehicleDto?: VehicleInfoVehicleDTO,
  rootMunicipio?: string
): VehicleOwner => {
  // Crear un vehículo a partir de la información del propietario o del vehículo
  // Priorizar información del vehículo si está disponible
  const vehicle: VehicleOwnerVehicle = vehicleDto
    ? mapVehicleDTO(vehicleDto, rootMunicipio)
    : {
        plate: dto.placa ?? '',
        model: dto.modelo ? Number.parseInt(dto.modelo, 10) : new Date().getFullYear(),
        brandName: dto.marca ?? undefined,
        lineName: dto.linea ?? undefined,
        departmentName: dto.departamento ?? undefined,
        municipalityName: dto.municipio ?? rootMunicipio ?? undefined,
      };

  // Extraer documento del propietario, intentando diferentes campos posibles
  const ownerDocument =
    dto.nume_doc?.trim() ?? (dto as any).numeroDocumento?.trim() ?? (dto as any).documento?.trim() ?? '';

  return {
    name: dto.nombre ?? '',
    document: ownerDocument,
    clientId: 0, // No viene en la nueva estructura
    address: null,
    municipalityCode: dto.municipio ?? rootMunicipio ?? null,
    departmentCode: dto.departamento ?? vehicleDto?.departamento ?? null,
    phones: [],
    email: null,
    notes: null,
    vehicles: [vehicle],
  };
};

/**
 * Mapea el detalle de deuda a información de vigencia municipal
 */
const mapDebtDetailToMunicipalValidity = (
  detail: VehicleDebtDetailDTO,
  municipality: string
): MunicipalValidityInfo | null => {
  if (!detail.vige_liqui || !detail.nume_liqui) {
    return null;
  }

  // Convertir año de vigencia de string a number
  const validity = Number.parseInt(detail.vige_liqui, 10);
  if (Number.isNaN(validity)) {
    return null;
  }

  // Convertir número de liquidación de string a number
  const liquidationNumber = Number.parseInt(detail.nume_liqui, 10);
  if (Number.isNaN(liquidationNumber)) {
    return null;
  }

  // Calcular total de consorcio desde derechos_liqui
  const totalConsortium = (detail.derechos_liqui ?? []).reduce(
    (sum, derecho) => sum + (derecho.total ?? derecho.valor ?? 0),
    0
  );

  // Obtener código de concepto
  const invoiceCode = detail.codi_conce ?? detail.cons_liqui?.toString() ?? '';

  return {
    validity,
    liquidationNumber,
    invoiceCode,
    totalTransit: detail.totalValorTransito ?? detail.valorConcepto ?? 0,
    totalConsortium,
    transitSystem: detail.cons_liqui ?? 1,
    plate: detail.placa ?? '',
    registrationMunicipality: municipality,
    observation: detail.desc_conce ?? detail.codi_conce ?? '',
  };
};

/**
 * Mapea el DTO completo de la respuesta del endpoint /transito/deuda/consultar
 * a la entidad VehicleInfoByPlate
 */
export const mapVehicleInfoByPlateDTOToEntity = (dto: VehicleInfoByPlateDTO): VehicleInfoByPlate => {
  // Si hay un propietario, crear el owner
  const owners: VehicleOwner[] = [];

  if (dto.propietario) {
    // Pasar el municipio del nivel raíz que puede ser más confiable
    const owner = mapOwnerDTO(dto.propietario, dto.vehiculo, dto.municipio);
    owners.push(owner);
  }

  // Obtener la placa del vehículo o del propietario
  const plate = dto.vehiculo?.placa ?? dto.propietario?.placa ?? '';

  // Mapear vigencias municipales pendientes desde el campo detalle
  const municipalValidities: MunicipalValidityInfo[] = [];
  // Priorizar municipio del vehículo, luego del nivel raíz, luego del propietario
  const municipality =
    dto.vehiculo?.municipio?.trim() ?? dto.municipio?.trim() ?? dto.propietario?.municipio?.trim() ?? '';

  // Extraer años de vigencia de las deudas del nivel raíz
  const debtYears: number[] = [];

  if (dto.deudas && Array.isArray(dto.deudas)) {
    dto.deudas.forEach((deuda) => {
      if (deuda?.vigencia) {
        const year = Number.parseInt(deuda.vigencia, 10);
        if (!Number.isNaN(year) && year > 1900 && year < 2100) {
          debtYears.push(year);
        }
      }
    });
    // Ordenar años de mayor a menor
    debtYears.sort((a, b) => b - a);
  }

  if (dto.propietario?.detalle && dto.propietario.detalle.length > 0) {
    dto.propietario.detalle.forEach((detalle) => {
      const validity = mapDebtDetailToMunicipalValidity(detalle, municipality);
      if (validity) {
        municipalValidities.push(validity);
      }
    });
  }

  // Determinar si tiene deudas pendientes
  const hasPendingDebts = (dto.cantidadDeudas ?? 0) > 0 || municipalValidities.length > 0;

  return {
    owners,
    client: 0, // No viene en la nueva estructura
    plate,
    totalOwners: owners.length,
    totalVehicles: owners.reduce((acc, owner) => acc + owner.vehicles.length, 0),
    municipalValidities: municipalValidities.length > 0 ? municipalValidities : undefined,
    hasPendingDebts,
    totalDebtsAmount: dto.valorTotalDeudas,
    debtYears: debtYears.length > 0 ? debtYears : undefined,
    // Preservar DTO original para validaciones (similar a TransitDebtEntity.raw)
    raw: dto,
  };
};

const ownerVehicleToVehicleByDocument = (vehicle: VehicleOwnerVehicle): VehicleByDocument => ({
  plate: vehicle.plate,
  model: vehicle.model,
  engine: vehicle.displacement ?? 0,
  brand: vehicle.brandName ?? '',
  line: vehicle.lineName ?? '',
  class: vehicle.className ?? '',
  bodyType: vehicle.bodyName ?? '',
  service: '',
  capacity: vehicle.capacity ?? 0,
  axes: vehicle.axes ?? 0,
  departmentCode: vehicle.departmentCode ?? '',
  department: vehicle.departmentName ?? '',
  municipalityCode: vehicle.municipalityCode ?? '',
  municipality: vehicle.municipalityName ?? '',
  international: 0,
});

/**
 * Busca IDs de ubicación usando códigos DANE
 */
const findLocationIdsByDaneCode = (
  vehicleByDoc: VehicleByDocument,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId?: number; municipalityId?: number } => {
  if (!vehicleByDoc.departmentCode) {
    return {};
  }

  const foundDepartmentId = findDepartmentIdByDaneCode(vehicleByDoc.departmentCode, departments);
  if (!foundDepartmentId) {
    return {};
  }

  const municipalities = municipalitiesByDepartmentId.get(foundDepartmentId) ?? [];
  const locationIds = findLocationIdsByDaneCodes(vehicleByDoc, departments, municipalities);
  return {
    departmentId: locationIds.departmentId,
    municipalityId: locationIds.municipalityId,
  };
};

/**
 * Busca IDs cuando el departamento parece un código DANE (1-3 dígitos)
 */
const findLocationIdsWhenDepartmentIsCode = (
  departmentValue: string,
  municipalityValue: string | undefined,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId?: number; municipalityId?: number } => {
  const departmentAsCode = /^\d{1,3}$/.test(departmentValue);
  if (!departmentAsCode) {
    return {};
  }

  const foundDepartmentId = findDepartmentIdByDaneCode(departmentValue, departments);
  if (!foundDepartmentId) {
    return {};
  }

  const municipalities = municipalitiesByDepartmentId.get(foundDepartmentId) ?? [];
  let municipalityId: number | undefined;

  if (municipalityValue) {
    const municipalityAsCode = /^\d{5}$/.test(municipalityValue);
    if (municipalityAsCode) {
      const municipality = municipalities.find((m) => m.code === municipalityValue);
      municipalityId = municipality?.id;
    } else {
      municipalityId = findMunicipalityIdByName(municipalityValue, municipalities);
    }
  }

  return {
    departmentId: foundDepartmentId,
    municipalityId,
  };
};

/**
 * Busca IDs por nombre, incluyendo búsqueda solo por municipio si el departamento está vacío
 */
const findLocationIdsByNameHelper = (
  departmentValue: string,
  municipalityValue: string | undefined,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId?: number; municipalityId?: number } => {
  if (!departmentValue && municipalityValue) {
    // Buscar municipio en todos los departamentos cargados
    for (const [deptId, municipalities] of municipalitiesByDepartmentId.entries()) {
      const foundMunicipalityId = findMunicipalityIdByName(municipalityValue, municipalities);
      if (foundMunicipalityId) {
        return {
          departmentId: deptId,
          municipalityId: foundMunicipalityId,
        };
      }
    }
    return {};
  }

  // Buscar por nombre de departamento y municipio
  const locationIds = findLocationIdsByName(
    departmentValue,
    municipalityValue,
    departments,
    municipalitiesByDepartmentId
  );
  return {
    departmentId: locationIds.departmentId,
    municipalityId: locationIds.municipalityId,
  };
};

/**
 * Busca todos los IDs de ubicación posibles para un vehículo
 */
const findAllLocationIds = (
  vehicleByDoc: VehicleByDocument,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>
): { departmentId?: number; municipalityId?: number } => {
  // 1. Intentar obtener IDs usando códigos DANE primero
  let locationIds = findLocationIdsByDaneCode(vehicleByDoc, departments, municipalitiesByDepartmentId);
  if (locationIds.departmentId) {
    return locationIds;
  }

  // 2. Si no se encontraron IDs por código DANE, intentar por código DANE como string o por nombre
  if (!vehicleByDoc.department) {
    return {};
  }

  const departmentValue = vehicleByDoc.department.trim();
  const municipalityValue = vehicleByDoc.municipality?.trim();

  // Intentar primero como código DANE si parece un código
  locationIds = findLocationIdsWhenDepartmentIsCode(
    departmentValue,
    municipalityValue,
    departments,
    municipalitiesByDepartmentId
  );
  if (locationIds.departmentId) {
    return locationIds;
  }

  // Si aún no se encontró el departamento, intentar por nombre
  return findLocationIdsByNameHelper(departmentValue, municipalityValue, departments, municipalitiesByDepartmentId);
};

/**
 * Valida y prepara el input final del vehículo
 */
const prepareVehicleInput = (
  vehicleByDoc: VehicleByDocument,
  departmentId: number | undefined,
  municipalityId: number | undefined
): CreateVehicleInput | null => {
  const baseInput = mapVehicleByDocumentToCreateInput(vehicleByDoc);

  // Validar que plate y model estén presentes (requeridos por la API)
  if (!baseInput.plate || !baseInput.model) {
    return null;
  }

  // Validar que model esté en rango válido (1900 a current year + 1)
  const currentYear = new Date().getFullYear();
  const minYear = 1900;
  const maxYear = currentYear + 1;
  if (baseInput.model < minYear || baseInput.model > maxYear) {
    baseInput.model = currentYear;
  }

  // Reemplazar con los IDs reales encontrados
  return {
    ...baseInput,
    departmentId: departmentId ?? baseInput.departmentId,
    municipalityId: municipalityId ?? baseInput.municipalityId,
  };
};

/**
 * Mapea VehicleInfoByPlate a CreateVehicleInput[] usando los IDs reales de departamentos y municipios
 *
 * @param info - Información del vehículo por placa
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesByDepartmentId - Map de municipios agrupados por departmentId
 * @returns Array de CreateVehicleInput con los IDs reales de ubicación
 */
export const mapVehicleInfoToCreateInputs = (
  info: VehicleInfoByPlate,
  departments: Department[] = [],
  municipalitiesByDepartmentId: Map<number, Municipality[]> = new Map()
): CreateVehicleInput[] => {
  const seen = new Set<string>();

  const allVehicles = info.owners.flatMap((owner) => owner.vehicles);

  const createInputs = allVehicles
    .filter((vehicle) => {
      if (!vehicle.plate) {
        return false;
      }
      const normalized = vehicle.plate.toUpperCase();
      if (seen.has(normalized)) {
        return false;
      }
      seen.add(normalized);
      return true;
    })
    .map((vehicle) => {
      // Convertir a VehicleByDocument
      const vehicleByDoc = ownerVehicleToVehicleByDocument(vehicle);

      // Buscar todos los IDs de ubicación posibles
      const locationIds = findAllLocationIds(vehicleByDoc, departments, municipalitiesByDepartmentId);

      // Validar y preparar el input final
      return prepareVehicleInput(vehicleByDoc, locationIds.departmentId, locationIds.municipalityId);
    })
    .filter((input): input is CreateVehicleInput => input !== null);

  return createInputs;
};
