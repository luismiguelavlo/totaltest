/**
 * Tipos para el carrito de compras
 * 
 * @module CartTypes
 * @since 1.0.0
 */

/**
 * Información del vehículo en el carrito
 */
export interface Vehicle {
  plate: string;
  location?: string;
  department?: string;
  municipality?: string;
  make: string;
  model: string;
  type: string;
  displacement?: string;
  engine?: string;
}

/**
 * Información del documento en el carrito
 */
export interface Document {
  id: string;
  number: string;
  entity: string;
  filingDate: string;
  department: string;
  grantor: string;
  beneficiary: string;
}

/**
 * Información de un pago en el carrito
 */
export interface Payment {
  id: string;
  name: string;
  validity?: string;
  price: number;
  status: 'pending' | 'warning' | 'selected' | 'expired';
  daysRemaining?: number;
  isSelected: boolean;
  validities?: string[]; // Para "Tran. Municipal" con deudas
  showCheckbox?: boolean; // Flag para mostrar/ocultar checkbox
}

