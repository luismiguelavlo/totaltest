/**
 * Entidades de dominio para vehículos
 */

/**
 * Vehículo asociado a un documento
 * Representa un vehículo obtenido mediante búsqueda por documento
 */
export interface VehicleByDocument {
  plate: string;
  model: number;
  engine: number;
  brand: string;
  line: string;
  class: string;
  bodyType: string;
  service: string;
  capacity: number;
  axes: number;
  departmentCode: string;
  department: string;
  municipalityCode: string;
  municipality: string;
  international: number;
}

/**
 * Respuesta completa de la API de vehículos por documento
 */
export interface VehiclesByDocumentResponse {
  resultado: string;
  vehiculos: VehicleByDocument[];
  cliente: number;
  documento: string;
  totalVehiculos: number;
}

/**
 * Tipo de vehículo para la API de creación en bulk
 */
export type VehicleType = "car" | "jeep" | "motorcycle" | "van" | "pickup-truck" | "taxi" | "bus" | "truck" | "box-truck";

/**
 * Vehículo para creación en bulk
 */
export interface CreateVehicleInput {
  plate: string;
  model: number;
  displacement?: number;
  Brand_name?: string;
  line_name?: string;
  class_name?: string;
  body_name?: string;
  departmentId?: number;
  municipalityId?: number;
  vehicleType?: VehicleType;
}

/**
 * Vehículo creado (respuesta de la API)
 */
export interface CreatedVehicle {
  id: string;
  plate: string;
  vehicleType: string;
  brand: string;
  model: string;
  year: number;
  displacement: number | null;
  brandName: string;
  className: string | null;
  bodyName: string | null;
  departmentId: number | null;
  municipalityId: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Respuesta de creación en bulk de vehículos
 */
export interface CreateVehiclesBulkResponse {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicles: CreatedVehicle[];
    total: number;
    created: number;
  };
}

/**
 * Input para agregar fecha de expiración de SOAT
 */
export interface AddSoatExpirationInput {
  plate: string;
  date: string; // Formato dd-MM-yyyy
}

/**
 * Vehículo con fecha de expiración de SOAT actualizada
 */
export interface VehicleWithSoatExpiration {
  id: string;
  plate: string;
  vehicleType: string;
  soatExpiration: string; // ISO date string
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Respuesta de agregar fecha de expiración de SOAT
 */
export interface AddSoatExpirationResponse {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicle: VehicleWithSoatExpiration;
  };
}

/**
 * Input para agregar fecha de expiración de Tecnicomecánica
 */
export interface AddTechnicalInspectionExpirationInput {
  plate: string;
  date: string; // Formato dd-MM-yyyy
}

/**
 * Vehículo con fecha de expiración de Tecnicomecánica actualizada
 */
export interface VehicleWithTechnicalInspectionExpiration {
  id: string;
  plate: string;
  vehicleType?: string;
  technicalInspectionExpiration: string; // ISO date string
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Respuesta de agregar fecha de expiración de Tecnicomecánica
 */
export interface AddTechnicalInspectionExpirationResponse {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicle: VehicleWithTechnicalInspectionExpiration;
  };
}

/**
 * Departamento embebido en un vehículo
 */
export interface EmbeddedDepartment {
  id: number;
  name: string;
  code: string;
}

/**
 * Municipio embebido en un vehículo
 */
export interface EmbeddedMunicipality {
  id: number;
  name: string;
  code: string;
  departmentId: number;
}

/**
 * Deuda asociada a un vehículo
 */
export interface VehicleDebt {
  debtType: string;
  startDate: string;
  endDate: string;
  hasPaid: boolean;
  paidDate: string | null;
  notes: string | null;
}

/**
 * Vehículo del usuario (obtenido desde /vehicles/me)
 */
export interface UserVehicle {
  id: string;
  plate: string;
  vehicleType: string;
  brand: string;
  model: string;
  year: number;
  displacement: number | null;
  brandName: string;
  className: string | null;
  bodyName: string | null;
  department: EmbeddedDepartment | null;
  municipality: EmbeddedMunicipality | null;
  debts: VehicleDebt[];
  soatExpiration?: string | null; // ISO date string (opcional, viene después de agregar SOAT)
  technicalInspectionExpiration?: string | null; // ISO date string (opcional, viene después de agregar Tecnicomecánica)
  createdAt: string;
  updatedAt: string;
}

/**
 * Metadata de paginación
 */
export interface PaginationMetadata {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * Respuesta del endpoint /vehicles/me
 */
export interface UserVehiclesResponse {
  status: {
    code: number;
    message: string;
  };
  data: {
    vehicles: UserVehicle[];
    total: number;
    pagination?: PaginationMetadata;
  };
}

/**
 * Vehículo devuelto por la búsqueda puntual de IUVA (por placa)
 */
export interface VehicleOwnerVehicle {
  plate: string;
  model: number;
  displacement?: number;
  brandName?: string;
  lineName?: string;
  className?: string;
  bodyName?: string;
  capacity?: number;
  axes?: number;
  departmentCode?: string;
  departmentName?: string;
  municipalityCode?: string;
  municipalityName?: string;
}

/**
 * Propietario asociado a la búsqueda por placa
 */
export interface VehicleOwner {
  name: string;
  document: string;
  clientId: number;
  address?: string | null;
  municipalityCode?: string | null;
  departmentCode?: string | null;
  phones?: Array<string | null>;
  email?: string | null;
  notes?: string | null;
  vehicles: VehicleOwnerVehicle[];
}

/**
 * Información de vigencias municipales pendientes
 */
export interface MunicipalValidityInfo {
  validity: number; // Año de vigencia
  liquidationNumber: number; // Número de liquidación
  invoiceCode: string; // Código de concepto
  totalTransit: number; // Valor total de tránsito
  totalConsortium: number; // Valor de consorcio
  transitSystem: number; // Sistema de tránsito
  plate: string; // Placa
  registrationMunicipality: string; // Municipio de registro
  observation: string; // Observación/descripción
}

/**
 * Entidad para la respuesta completa al consultar una placa
 */
export interface VehicleInfoByPlate {
  owners: VehicleOwner[];
  client: number;
  plate: string;
  totalOwners: number;
  totalVehicles: number;
  // Información de vigencias municipales pendientes
  municipalValidities?: MunicipalValidityInfo[];
  // Indica si tiene deudas pendientes
  hasPendingDebts?: boolean;
  // Valor total de deudas
  totalDebtsAmount?: number;
  // Años de vigencia de las deudas municipales (ej: [2025, 2024, 2023])
  debtYears?: number[];
  // DTO original de la respuesta del API (preservado para validaciones)
  raw?: import('@/infraestructure/interfaces/vehicle-info-by-plate.interface').VehicleInfoByPlateDTO;
}

/**
 * Respuesta de eliminación de vehículo (soft delete)
 */
export interface DeleteVehicleResponse {
  status: {
    code: number;
    message: string;
  };
}

