/**
 * Interfaz para el vehículo en la respuesta del endpoint /transito/deuda/consultar
 */
export interface VehicleInfoVehicleDTO {
  placa?: string;
  marca?: string;
  linea?: string;
  modelo?: string;
  departamento?: string;
  municipio?: string;
  servicio?: string;
}

/**
 * Interfaz para el detalle de deuda en la respuesta del propietario
 */
export interface VehicleDebtDetailDTO {
  placa?: string;
  nume_liqui?: string;
  vige_liqui?: string;
  totalValorTransito?: number;
  fecha_envio?: string;
  codi_conce?: string;
  desc_conce?: string;
  tipo_conce?: string;
  valorConcepto?: number;
  cons_liqui?: number;
  derechos_liqui?: Array<{
    derecho?: string;
    derechoId?: string;
    intereses?: number;
    total?: number;
    valor?: number;
  }>;
}

/**
 * Interfaz para el propietario en la respuesta del endpoint /transito/deuda/consultar
 */
export interface VehicleInfoOwnerDTO {
  placa?: string;
  marca?: string;
  linea?: string;
  modelo?: string;
  departamento?: string;
  municipio?: string;
  fechapropiedad?: string;
  nombre?: string;
  tipo_doc?: string;
  nume_doc?: string;
  servicio?: string;
  actual?: string;
  exitoso?: string;
  cantidad?: number;
  detalle?: VehicleDebtDetailDTO[];
}

/**
 * Interfaz para una deuda en el array de deudas
 */
export interface VehicleDebtDTO {
  codigoFactura?: string;
  numeroLiquidacion?: string;
  vigencia?: string; // Año de la vigencia (ej: "2025", "2024")
  valorTotal?: number;
  valorConsorcio?: number;
  valorSistematizacion?: number;
  fechaEnvio?: string;
  conceptos?: Array<{
    codigo?: string;
    descripcion?: string;
    tipo?: string;
    valor?: number;
  }>;
}

/**
 * Interfaz para la respuesta completa del endpoint /transito/deuda/consultar
 */
export interface VehicleInfoByPlateDTO {
  municipio?: string;
  vehiculo?: VehicleInfoVehicleDTO;
  propietario?: VehicleInfoOwnerDTO;
  cantidadDeudas?: number;
  // Array de deudas con información de vigencia
  deudas?: (VehicleDebtDTO | null)[];
  valorTotalDeudas?: number;
  exitoso?: boolean;
  mensajeError?: string;
  codigoError?: number;
  tipoError?: string;
}
