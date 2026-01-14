import { CreateVehicleInput, CreatedVehicle, CreateVehiclesBulkResponse, VehicleType, VehicleByDocument } from "@/core/entities/vehicle.entity";
import { CreateVehicleRequestDTO, CreateVehiclesBulkRequestDTO, CreatedVehicleDTO, CreateVehiclesBulkResponseDTO } from "@/infraestructure/interfaces/vehicles-bulk-response.interface";

/**
 * Mapea un vehículo creado desde el DTO a la entidad de dominio
 * 
 * @param dto - DTO del vehículo creado desde la API
 * @returns Entidad CreatedVehicle
 */
export const mapCreatedVehicleDTOToEntity = (dto: CreatedVehicleDTO): CreatedVehicle => ({
  id: dto.id ?? "",
  plate: dto.plate ?? "",
  vehicleType: dto.vehicleType ?? "",
  brand: dto.brand ?? "",
  model: dto.model ?? "",
  year: dto.year ?? 0,
  displacement: dto.displacement ?? null,
  brandName: dto.brandName ?? "",
  className: dto.className ?? null,
  bodyName: dto.bodyName ?? null,
  departmentId: dto.departmentId ?? null,
  municipalityId: dto.municipalityId ?? null,
  createdAt: dto.createdAt ?? "",
  updatedAt: dto.updatedAt ?? "",
});

/**
 * Mapea la respuesta completa de creación en bulk a la entidad de dominio
 * 
 * @param dto - DTO de la respuesta completa desde la API
 * @returns Entidad CreateVehiclesBulkResponse
 */
export const mapCreateVehiclesBulkResponseDTOToEntity = (dto: CreateVehiclesBulkResponseDTO): CreateVehiclesBulkResponse => ({
  status: {
    code: dto.status?.code ?? 0,
    message: dto.status?.message ?? "",
  },
  data: {
    vehicles: dto.data?.vehicles?.map(mapCreatedVehicleDTOToEntity) ?? [],
    total: dto.data?.total ?? 0,
    created: dto.data?.created ?? 0,
  },
});

/**
 * Mapea una entidad CreateVehicleInput a su DTO de request
 * 
 * @param input - Entidad CreateVehicleInput
 * @returns DTO CreateVehicleRequestDTO
 */
export const mapCreateVehicleInputToDTO = (input: CreateVehicleInput): CreateVehicleRequestDTO => {
  // El backend requiere que si class_name y body_name están presentes, tengan al menos 1 carácter
  // Por lo tanto, si están vacíos o solo espacios, los enviamos como undefined
  const trimOrUndefined = (value: string | undefined): string | undefined => {
    if (!value) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const dto = {
    plate: input.plate,
    model: input.model,
    displacement: input.displacement,
    Brand_name: trimOrUndefined(input.Brand_name),
    line_name: trimOrUndefined(input.line_name),
    class_name: trimOrUndefined(input.class_name),
    body_name: trimOrUndefined(input.body_name),
    departmentId: input.departmentId,
    municipalityId: input.municipalityId,
    vehicleType: input.vehicleType,
  };

  return dto;
};

/**
 * Mapea un array de entidades CreateVehicleInput a su DTO de request
 * 
 * @param inputs - Array de entidades CreateVehicleInput
 * @returns DTO CreateVehiclesBulkRequestDTO
 */
export const mapCreateVehiclesBulkInputToDTO = (inputs: CreateVehicleInput[]): CreateVehiclesBulkRequestDTO => {
  const dto = {
    vehicles: inputs.map(mapCreateVehicleInputToDTO),
  };

  return dto;
};

/**
 * Helper function para convertir un código (string) a ID (number)
 * Intenta convertir directamente, si falla retorna undefined
 * 
 * @param code - Código a convertir (ej: "68", "68001")
 * @returns ID convertido o undefined si no se puede convertir
 */
const convertCodeToId = (code: string | undefined): number | undefined => {
  if (!code) return undefined;
  const id = parseInt(code, 10);
  return isNaN(id) ? undefined : id;
};

/**
 * Convierte un código de departamento (string) a ID (number)
 * Intenta convertir directamente, si falla retorna undefined
 * 
 * @param code - Código del departamento (ej: "68")
 * @returns ID del departamento o undefined si no se puede convertir
 */
const convertDepartmentCodeToId = (code: string | undefined): number | undefined => {
  return convertCodeToId(code);
};

/**
 * Convierte un código de municipio (string) a ID (number)
 * Intenta convertir directamente, si falla retorna undefined
 * 
 * @param code - Código del municipio (ej: "68001")
 * @returns ID del municipio o undefined si no se puede convertir
 */
const convertMunicipalityCodeToId = (code: string | undefined): number | undefined => {
  return convertCodeToId(code);
};

/**
 * Mapea NOMB_CLASE a VehicleType de la API
 * 
 * @param className - Nombre de la clase del vehículo (ej: "MOTOCICLETA", "AUTOMOVIL")
 * @returns VehicleType o "car" por defecto
 */
const mapClassNameToVehicleType = (className: string | undefined): VehicleType => {
  if (!className) return "car";
  const upperClass = className.toUpperCase();
  
  if (upperClass.includes("MOTOCICLETA")) return "motorcycle";
  if (upperClass.includes("AUTOMOVIL")) return "car";
  if (upperClass.includes("CAMIONETA") || upperClass.includes("PICKUP")) return "pickup-truck";
  if (upperClass.includes("CAMION")) return "truck";
  if (upperClass.includes("BUS") || upperClass.includes("BUSETA")) return "bus";
  if (upperClass.includes("VAN") || upperClass.includes("FURGON")) return "van";
  if (upperClass.includes("JEEP") || upperClass.includes("SUV")) return "jeep";
  if (upperClass.includes("TAXI")) return "taxi";
  if (upperClass.includes("BOX") || upperClass.includes("ESTACAS")) return "box-truck";
  
  return "car"; // Default
};

/**
 * Mapea un VehicleByDocument a CreateVehicleInput para la API
 * 
 * @param vehicleByDoc - Vehículo obtenido por documento
 * @returns Entidad CreateVehicleInput lista para enviar a la API
 */
export const mapVehicleByDocumentToCreateInput = (vehicleByDoc: VehicleByDocument): CreateVehicleInput => {
  const departmentId = convertDepartmentCodeToId(vehicleByDoc.departmentCode);
  const municipalityId = convertMunicipalityCodeToId(vehicleByDoc.municipalityCode);
  const vehicleType = mapClassNameToVehicleType(vehicleByDoc.class);

  // Helper para convertir strings vacíos a undefined
  const trimOrUndefined = (value: string | undefined): string | undefined => {
    if (!value) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const createInput = {
    plate: vehicleByDoc.plate ?? "",
    model: vehicleByDoc.model ?? new Date().getFullYear(),
    displacement: vehicleByDoc.engine > 0 ? vehicleByDoc.engine : undefined,
    Brand_name: trimOrUndefined(vehicleByDoc.brand),
    line_name: trimOrUndefined(vehicleByDoc.line),
    class_name: trimOrUndefined(vehicleByDoc.class),
    body_name: trimOrUndefined(vehicleByDoc.bodyType),
    departmentId: departmentId,
    municipalityId: municipalityId,
    vehicleType: vehicleType,
  };

  return createInput;
};

