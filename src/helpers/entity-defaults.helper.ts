/**
 * Helper para construir valores por defecto de formularios de entidades
 *
 * @module EntityDefaultsHelper
 * @since 1.0.0
 */

import { VehicleData, PropertyData } from '@/types/validity.types';

/**
 * Valores por defecto para formulario de vehículo
 */
interface VehicleDefaults {
  plate: string;
  municipality: string;
  department: string;
  docType: string;
  docNumber: string;
}

/**
 * Valores por defecto para formulario de propiedad
 */
interface PropertyDefaults {
  nickname: string;
  department: string | number | null;
  city: string | number | null;
  address: string;
}

/**
 * Construye los valores por defecto para formularios de vehículos o propiedades
 *
 * @param type - Tipo de entidad ("vehicle" o "property")
 * @param mode - Modo del formulario ("create" o "edit")
 * @param initialVehicle - Datos iniciales del vehículo (para modo edición)
 * @param initialProperty - Datos iniciales de la propiedad (para modo edición)
 * @returns Valores por defecto del formulario
 */
export const buildDefaultValues = (
  type: 'vehicle' | 'property',
  mode: 'create' | 'edit',
  initialVehicle?: VehicleData,
  initialProperty?: PropertyData
): VehicleDefaults | PropertyDefaults => {
  if (type === 'vehicle') {
    return mode === 'edit' && initialVehicle
      ? {
          plate: initialVehicle.plate ?? '',
          municipality: initialVehicle.meta?.city ?? '',
          department: initialVehicle.meta?.department ?? '',
          docType: '',
          docNumber: '',
        }
      : {
          plate: '',
          municipality: '',
          department: '',
          docType: '',
          docNumber: '',
        };
  }

  // Property defaults
  return mode === 'edit' && initialProperty
    ? {
        nickname: initialProperty.propertyName ?? '',
        // En modo edición, department y city se establecerán por ID en onShow del Dialog
        department: null,
        city: null,
        address: initialProperty.meta?.address ?? '',
      }
    : {
        nickname: '',
        department: null,
        city: null,
        address: '',
      };
};

