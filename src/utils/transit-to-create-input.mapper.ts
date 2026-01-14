import { TransitDebtEntity } from '@/core/use-cases/transit/search-transit-debt.use-case';
import { CreateVehicleInput, VehicleType } from '@/core/entities/vehicle.entity';
import { Department, Municipality } from '@/core/entities/location.entity';
import { findLocationIdsByName, findDepartmentIdByName } from '@/helpers/vehicle-location.helper';

/**
 * Detecta el tipo de vehículo basado en el formato de la placa
 *
 * @param plate - Placa del vehículo (ej: "DPU54G", "ABC123")
 * @returns VehicleType detectado o null si no se puede determinar
 */
const detectVehicleTypeByPlate = (plate: string | undefined): VehicleType | null => {
  if (!plate) return null;

  const normalizedPlate = plate.trim().toUpperCase();

  // Formato de motocicleta: 3 letras + 2 números + 1 letra (ej: DPU54G, ABC12D)
  const motorcyclePattern = /^[A-Z]{3}\d{2}[A-Z]$/;
  if (motorcyclePattern.test(normalizedPlate)) {
    return 'motorcycle';
  }

  return null;
};

/**
 * Mapea el servicio del vehículo a VehicleType
 *
 * @param service - Servicio del vehículo (ej: "Particular", "Taxi", "Servicio Público")
 * @param plate - Placa del vehículo (opcional, para detectar motos por formato)
 * @returns VehicleType mapeado
 */
const mapServiceToVehicleType = (service: string | undefined, plate?: string): VehicleType => {
  // Primero intentar detectar por formato de placa (prioridad para motos)
  const plateType = detectVehicleTypeByPlate(plate);
  if (plateType) {
    return plateType;
  }

  if (!service) return 'car';
  const normalized = service.toLowerCase().trim();

  // "Particular" generalmente es un carro
  if (normalized.includes('particular')) return 'car';
  if (normalized.includes('taxi')) return 'taxi';
  if (normalized.includes('servicio publico') || normalized.includes('servicio público')) return 'bus';
  if (normalized.includes('carga') || normalized.includes('transporte')) return 'truck';

  return 'car'; // Default
};

/**
 * Mapea TransitDebtEntity a CreateVehicleInput[]
 *
 * Extrae la información del vehículo desde la respuesta de la API de tránsito
 * y la convierte al formato requerido por /vehicles/bulk.
 *
 * @param transitDebt - Respuesta de la API de tránsito
 * @param departments - Lista de departamentos cargados
 * @param municipalitiesByDepartmentId - Map de municipios agrupados por departmentId
 * @param foundDepartmentName - Nombre del departamento encontrado (opcional, si ya se encontró antes)
 * @param foundMunicipalityName - Nombre del municipio encontrado (opcional, si ya se encontró antes)
 * @returns Array de CreateVehicleInput listo para /vehicles/bulk
 */
export const mapTransitDebtToCreateInputs = (
  transitDebt: TransitDebtEntity,
  departments: Department[],
  municipalitiesByDepartmentId: Map<number, Municipality[]>,
  foundDepartmentName?: string,
  foundMunicipalityName?: string
): CreateVehicleInput[] => {
  const vehicle = transitDebt.vehicle;
  if (!vehicle?.placa) {
    return [];
  }

  // Parsear modelo (año) desde string a number
  const model = vehicle.modelo ? parseInt(vehicle.modelo, 10) : new Date().getFullYear();

  // Validar que el año esté en rango válido (1900 a currentYear + 1)
  const currentYear = new Date().getFullYear();
  const validModel = model >= 1900 && model <= currentYear + 1 ? model : currentYear;

  // Buscar IDs de ubicación por nombre
  // Priorizar nombres encontrados previamente, luego los del vehículo
  const departmentName = foundDepartmentName?.trim() ?? vehicle.departamento?.trim();
  const municipalityName = foundMunicipalityName?.trim() ?? vehicle.municipio?.trim();

  let departmentId: number | undefined;
  let municipalityId: number | undefined;

  if (departmentName && municipalityName) {
    // Buscar ambos por nombre
    const locationIds = findLocationIdsByName(
      departmentName,
      municipalityName,
      departments,
      municipalitiesByDepartmentId
    );
    departmentId = locationIds.departmentId;
    municipalityId = locationIds.municipalityId;
  } else if (departmentName) {
    // Solo buscar departamento
    departmentId = findDepartmentIdByName(departmentName, departments);

    // Si encontramos el departamento, buscar municipio en sus municipios
    if (departmentId && municipalityName) {
      const municipalities = municipalitiesByDepartmentId.get(departmentId) ?? [];

      const foundMunicipality = municipalities.find((m) => {
        const normalizedMunicipalityName = m.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();
        const normalizedSearchName = municipalityName
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();
        return normalizedMunicipalityName === normalizedSearchName;
      });
      municipalityId = foundMunicipality?.id;
    }
  }

  // Helper para convertir strings vacíos a undefined
  const trimOrUndefined = (value: string | undefined): string | undefined => {
    if (!value) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  return [
    {
      plate: vehicle.placa.toUpperCase().trim(),
      model: validModel,
      displacement: undefined, // No viene en tránsito
      Brand_name: trimOrUndefined(vehicle.marca),
      line_name: trimOrUndefined(vehicle.linea),
      class_name: undefined, // No viene en tránsito
      body_name: undefined, // No viene en tránsito
      departmentId: departmentId,
      municipalityId: municipalityId,
      vehicleType: mapServiceToVehicleType(vehicle.servicio, vehicle.placa),
    },
  ];
};
