import { VehicleByDocument, VehiclesByDocumentResponse } from "@/core/entities/vehicle.entity";
import { VehicleByDocumentDTO, VehiclesByDocumentResponseDTO } from "@/infraestructure/interfaces/vehicles-by-document-response.interface";

/**
 * Mapea un DTO de vehículo individual a la entidad de dominio
 * 
 * @param dto - DTO del vehículo desde la API
 * @returns Entidad VehicleByDocument
 */
const mapVehicleByDocumentDTOToEntity = (dto: VehicleByDocumentDTO): VehicleByDocument => ({
  plate: dto.PLACA ?? "",
  model: dto.MODELO ?? 0,
  engine: dto.CILINDRAJE ?? 0,
  brand: dto.NOMB_MARCA ?? "",
  line: dto.NOMB_LINEA ?? "",
  class: dto.NOMB_CLASE ?? "",
  bodyType: dto.NOMB_CARROCERIA ?? "",
  service: dto.NOMB_SERV ?? "",
  capacity: dto.CAPACIDAD ?? 0,
  axes: dto.NRO_EJES ?? 0,
  departmentCode: dto.COD_DEP_MATR ?? "",
  department: dto.DEPTO_MATR ?? "",
  municipalityCode: dto.COD_MUN_MATR ?? "",
  municipality: dto.MUNI_MATR ?? "",
  international: dto.INTERNACION ?? 0,
});

/**
 * Mapea la respuesta completa de la API a la entidad de dominio
 * 
 * @param dto - DTO de la respuesta completa desde la API
 * @returns Entidad VehiclesByDocumentResponse
 */
export const mapVehiclesByDocumentResponseDTOToEntity = (dto: VehiclesByDocumentResponseDTO): VehiclesByDocumentResponse => ({
  resultado: dto.resultado ?? "",
  vehiculos: dto.vehiculos?.map(mapVehicleByDocumentDTOToEntity) ?? [],
  cliente: dto.cliente ?? 0,
  documento: dto.documento ?? "",
  totalVehiculos: dto.totalVehiculos ?? 0,
});

