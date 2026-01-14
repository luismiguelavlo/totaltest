"use client";

import { useState, useMemo, useCallback } from "react";
import { VEHICLE_ICONS, PROPERTY_ICONS, PropertyIcon } from "@/app/(portal)/general/components/AddEntitySheet/components/EntityIconSelector/icons";
import { ImmovableType } from "@/core/entities/immovable.entity";
import { AddEntityType, SheetMode } from "@/types/entityTypes";
import { PropertyData } from "@/types/validity.types";

/**
 * Props para el hook useEntityIconSelector
 */
interface UseEntityIconSelectorProps {
  type: AddEntityType;
  mode: SheetMode;
  initialProperty?: PropertyData;
}

/**
 * Retorno del hook useEntityIconSelector
 */
interface UseEntityIconSelectorReturn {
  icons: string[] | PropertyIcon[];
  selectedIdx: number | null;
  handleSelect: (idx: number) => void;
  getSelectedImmovableType: () => ImmovableType;
  preselectIcon: () => void;
}

/**
 * Hook para manejar la selección de iconos de entidades
 * 
 * Encapsula toda la lógica de selección de iconos incluyendo:
 * - Gestión del índice seleccionado
 * - Obtención del tipo de immovable basado en el icono
 * - Preselección de iconos en modo edición
 * 
 * @param props - Propiedades del hook
 * @returns Objeto con iconos, índice seleccionado y handlers
 * 
 * @example
 * ```tsx
 * const iconSelector = useEntityIconSelector({
 *   type: "property",
 *   mode: "edit",
 *   initialProperty
 * });
 * 
 * <EntityIconSelector
 *   icons={iconSelector.icons}
 *   selectedIndex={iconSelector.selectedIdx}
 *   onSelect={iconSelector.handleSelect}
 * />
 * ```
 */
export const useEntityIconSelector = ({
  type,
  mode,
  initialProperty,
}: UseEntityIconSelectorProps): UseEntityIconSelectorReturn => {
  const icons = useMemo(() => (type === "vehicle" ? VEHICLE_ICONS : PROPERTY_ICONS), [type]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0);

  // Helper para obtener el tipo de immovable basado en el icono seleccionado
  const getSelectedImmovableType = useCallback((): ImmovableType => {
    if (type !== "property" || selectedIdx === null) return "house";
    const selectedIcon = icons[selectedIdx];
    // Si es PropertyIcon, usar su tipo; si es string (vehículo), usar fallback
    const immovableType =
      selectedIcon && typeof selectedIcon === "object" && "type" in selectedIcon
        ? selectedIcon.type
        : "house";
    return immovableType as ImmovableType;
  }, [type, selectedIdx, icons]);

  const handleSelect = useCallback((idx: number) => {
    setSelectedIdx(idx);
  }, []);

  // Helper: Encontrar índice del icono por tipo
  const findIconIndexByType = useCallback(
    (targetType: string): number => {
      if (!Array.isArray(icons)) return 0;

      const index = icons.findIndex(
        (ic: any) => typeof ic === "object" && "type" in ic && ic.type === targetType
      );
      return index >= 0 ? index : 0;
    },
    [icons]
  );

  // Helper: Preseleccionar icono para propiedades en modo edición
  const preselectIcon = useCallback(() => {
    const isPropertyEditMode = type === "property" && mode === "edit";
    if (!isPropertyEditMode) {
      setSelectedIdx(0);
      return;
    }

    const currentType = initialProperty?.meta?.immovableType;
    if (!currentType) {
      setSelectedIdx(0);
      return;
    }

    const index = findIconIndexByType(currentType);
    setSelectedIdx(index);
  }, [type, mode, initialProperty, findIconIndexByType]);

  return {
    icons,
    selectedIdx,
    handleSelect,
    getSelectedImmovableType,
    preselectIcon,
  };
};

