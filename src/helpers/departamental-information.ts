/**
 * Configuración de departamentos para consultas de vigencias
 * 
 * @module DepartamentalInformation
 * @since 1.0.0
 */

interface DepartmentConfig {
  name: string;
  idParametro: number;
  id_client_sci: number;
  id_client_iuva: number;
}

/**
 * Obtiene la configuración de un departamento por su nombre
 * 
 * @param department - Nombre del departamento en minúsculas
 * @returns Configuración del departamento o null si no existe
 * 
 * @example
 * ```typescript
 * const config = getDepartamentalInformation('santander');
 * // { name: 'Santander', idParametro: 127, ... }
 * ```
 */
export const getDepartamentalInformation = (department: string): DepartmentConfig | null => {
  switch (department) {
    case 'santander':
      return {
        name: 'Santander',
        idParametro: 127,
        id_client_sci: 910,
        id_client_iuva: 1,
      };
    case 'guajira':
      return {
        name: 'Guajira',
        idParametro: 132,
        id_client_sci: 914,
        id_client_iuva: 20,
      };
    default:
      return null;
  }
};
