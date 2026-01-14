import { useCallback } from "react";
import { UseFormSetValue } from "react-hook-form";

/**
 * Custom hook para manejar la entrada del campo de placa en el formulario de vehículos
 * 
 * Este hook proporciona handlers para transformar la entrada del usuario en tiempo real:
 * - Convierte a mayúsculas
 * - Filtra caracteres no permitidos (solo letras y números)
 * - Limita la longitud a 6 caracteres
 * 
 * @param setValue - Función de react-hook-form para actualizar valores del formulario
 * @returns Objeto con el handler handlePlateInput
 */
export const useVehicleInputHandlers = (setValue: UseFormSetValue<any>) => {
  const handlePlateInput = useCallback((e: React.FormEvent<HTMLInputElement>) => {
    const el = e.currentTarget as HTMLInputElement;
    // Solo permitir letras y números, convertir a mayúsculas, máximo 6 caracteres
    const filtered = el.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setValue("plate", filtered, { shouldValidate: true });
  }, [setValue]);

  return {
    handlePlateInput,
  };
};
