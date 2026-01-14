import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store/store";
import { setPropertyIcon, removePropertyIcon } from "@/store/properties/propertiesSlice";

/**
 * Hook para gestionar los iconos de propiedades (immovables)
 * Persiste el SVG elegido por inmueble en Redux
 */
export const usePropertyIcons = () => {
  const dispatch = useDispatch();
  const propertyIcons = useSelector((state: RootState) => state.properties.propertyIcons);

  /**
   * Obtiene el icono guardado para un immovableId específico
   * @param immovableId - ID de la propiedad (immovable)
   * @returns Ruta del icono SVG o undefined si no existe
   */
  const getIcon = useCallback(
    (immovableId: string): string | undefined => {
      return propertyIcons[immovableId];
    },
    [propertyIcons]
  );

  /**
   * Guarda el icono para un immovableId
   * @param immovableId - ID de la propiedad (immovable)
   * @param iconPath - Ruta del icono SVG (ej: "/imgs/Casa.svg")
   */
  const saveIcon = useCallback(
    (immovableId: string, iconPath: string) => {
      dispatch(setPropertyIcon({ immovableId, iconPath }));
    },
    [dispatch]
  );

  /**
   * Elimina el icono guardado para un immovableId
   * @param immovableId - ID de la propiedad (immovable)
   */
  const removeIcon = useCallback(
    (immovableId: string) => {
      dispatch(removePropertyIcon(immovableId));
    },
    [dispatch]
  );

  return {
    getIcon,
    saveIcon,
    removeIcon,
    propertyIcons, // Exponer el diccionario completo si se necesita
  };
};

