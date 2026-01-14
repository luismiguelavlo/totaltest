/**
 * DTOs para las respuestas del endpoint de vehículos por documento
 */

/**
 * DTO de un vehículo individual en la respuesta de la API
 */
export interface VehicleByDocumentDTO {
  PLACA: string;
  MODELO: number;
  CILINDRAJE: number;
  NOMB_MARCA: string;
  NOMB_LINEA: string;
  NOMB_CLASE: string;
  NOMB_CARROCERIA: string;
  NOMB_SERV: string;
  CAPACIDAD: number;
  NRO_EJES: number;
  COD_DEP_MATR: string;
  DEPTO_MATR: string;
  COD_MUN_MATR: string;
  MUNI_MATR: string;
  INTERNACION: number;
}

/**
 * DTO de la respuesta completa del endpoint /v1/vehiculos/por-documento
 */
export interface VehiclesByDocumentResponseDTO {
  resultado: string;
  vehiculos: VehicleByDocumentDTO[];
  cliente: number;
  documento: string;
  totalVehiculos: number;
}

