'use client';

import { useCallback } from 'react';
import { Department, Municipality } from '@/core/entities/location.entity';
import { ImmovableType } from '@/core/entities/immovable.entity';
import { PropertyIcon } from '@/app/(portal)/general/components/AddEntitySheet/components/EntityIconSelector/icons';
import { useImmovables } from './useImmovables';
import { usePropertyIcons } from './usePropertyIcons';
import { useEntityPersistence } from './useEntityPersistence';

/**
 * Props para el hook usePropertyHandler
 */
interface UsePropertyHandlerProps {
  mode: 'create' | 'edit';
  origin: 'vehicle-payments' | 'default';
  initialProperty?: any;
  selectedIdx: number | null;
  icons: PropertyIcon[];
  departments: Department[];
  municipalities: Municipality[];
  getSelectedImmovableType: () => ImmovableType;
  onConfirm?: () => void;
  onPropertyUpdated?: () => void;
}

/**
 * Retorno del hook usePropertyHandler
 */
interface UsePropertyHandlerReturn {
  createNewProperty: (values: any) => Promise<void>;
  updateExistingProperty: (values: any) => Promise<void>;
  handlePropertyPersistence: (values: any, shouldSaveToGarage: boolean) => void;
  getDepartmentIdForUpdate: (values: any) => number | undefined;
  getMunicipalityIdForUpdate: (values: any) => number | undefined;
}

/**
 * Hook para manejar la lógica específica de propiedades
 *
 * Encapsula toda la lógica relacionada con propiedades incluyendo:
 * - Creación de nuevas propiedades
 * - Actualización de propiedades existentes
 * - Persistencia de propiedades
 * - Obtención de IDs para actualización
 *
 * @param props - Propiedades del hook
 * @returns Objeto con funciones para manejar propiedades
 *
 * @example
 * ```tsx
 * const propertyHandler = usePropertyHandler({
 *   mode,
 *   origin,
 *   initialProperty,
 *   selectedIdx,
 *   icons,
 *   departments,
 *   municipalities,
 *   getSelectedImmovableType,
 *   onPropertyUpdated
 * });
 *
 * await propertyHandler.createNewProperty(values);
 * ```
 */
export const usePropertyHandler = ({
  mode,
  origin,
  initialProperty,
  selectedIdx,
  icons,
  departments,
  municipalities,
  getSelectedImmovableType,
  onConfirm,
  onPropertyUpdated,
}: UsePropertyHandlerProps): UsePropertyHandlerReturn => {
  const { create: createImmovable, update: updateImmovable } = useImmovables();
  const { saveIcon } = usePropertyIcons();
  const { persistProperty } = useEntityPersistence();

  // Helper: Extraer dirección de los valores del formulario
  const extractAddress = useCallback((values: any): string => {
    return (
      values?.address ??
      values?.meta?.address ??
      values?.property?.address ??
      values?.owner?.address ??
      ''
    ).toString();
  }, []);

  // Helper: Extraer ruta del icono
  const extractIconPath = useCallback((selectedIcon: any): string => {
    return typeof selectedIcon === 'object' && 'icon' in selectedIcon ? selectedIcon.icon : selectedIcon;
  }, []);

  // Helper: Guardar icono de propiedad
  const savePropertyIcon = useCallback(
    (propertyId: string, iconPath: string) => {
      saveIcon(propertyId, iconPath);
    },
    [saveIcon]
  );

  // Helper: Validar IDs de departamento y municipio
  const validateLocationIds = useCallback((departmentId: number, municipalityId: number) => {
    if (Number.isNaN(departmentId) || departmentId <= 0) {
      throw new Error('Selecciona un departamento válido');
    }
    if (Number.isNaN(municipalityId) || municipalityId <= 0) {
      throw new Error('Selecciona un municipio válido');
    }
  }, []);

  // Helper: Obtener ID de departamento para actualización
  const getDepartmentIdForUpdate = useCallback(
    (values: any): number | undefined => {
      if (values?.department) {
        const deptId = typeof values.department === 'number' ? values.department : Number(values.department);
        return Number.isNaN(deptId) || deptId <= 0 ? undefined : deptId;
      }

      if (initialProperty?.meta?.department) {
        const deptName = initialProperty.meta.department;
        const foundDept = departments.find((d) => d.name === deptName);
        return foundDept?.id;
      }

      return undefined;
    },
    [initialProperty, departments]
  );

  // Helper: Obtener ID de municipio para actualización
  const getMunicipalityIdForUpdate = useCallback(
    (values: any): number | undefined => {
      if (values?.city) {
        const munId = typeof values.city === 'number' ? values.city : Number(values.city);
        return Number.isNaN(munId) || munId <= 0 ? undefined : munId;
      }

      if (initialProperty?.meta?.city) {
        const cityName = initialProperty.meta.city;
        const foundMun = municipalities.find((m) => m.name === cityName);
        return foundMun?.id;
      }

      return undefined;
    },
    [initialProperty, municipalities]
  );

  // Helper: Crear nueva propiedad
  const createNewProperty = useCallback(
    async (values: any) => {
      const derivedAddress = extractAddress(values);
      const propertyName = values?.nickname?.trim() ?? values?.address?.trim() ?? 'Propiedad';
      const immovableType = getSelectedImmovableType();

      const departmentId = typeof values?.department === 'number' ? values.department : Number(values?.department);
      const municipalityId = typeof values?.city === 'number' ? values.city : Number(values?.city);

      validateLocationIds(departmentId, municipalityId);

      const newImmovable = await createImmovable({
        name: propertyName,
        immovableType: immovableType,
        departmentId: departmentId,
        municipalityId: municipalityId,
        address: derivedAddress,
        notes: String(values?.notes ?? ''),
      });

      if (newImmovable?.id && selectedIdx !== null) {
        const selectedIcon = icons[selectedIdx];
        if (selectedIcon) {
          const iconPath = extractIconPath(selectedIcon);
          savePropertyIcon(newImmovable.id, iconPath);
        }
      }
    },
    [
      extractAddress,
      getSelectedImmovableType,
      validateLocationIds,
      createImmovable,
      selectedIdx,
      icons,
      extractIconPath,
      savePropertyIcon,
    ]
  );

  // Helper: Actualizar propiedad existente
  const updateExistingProperty = useCallback(
    async (values: any) => {
      if (!initialProperty?.id) return;

      const derivedAddress = extractAddress(values);
      const propertyName =
        values?.nickname?.trim() ?? values?.address?.trim() ?? initialProperty.propertyName ?? 'Propiedad';
      const immovableType = getSelectedImmovableType();

      const departmentIdForUpdate = getDepartmentIdForUpdate(values);
      const municipalityIdForUpdate = getMunicipalityIdForUpdate(values);

      const updateData: any = {
        name: propertyName,
        immovableType,
        address: derivedAddress,
        notes: values?.notes !== null && values?.notes !== undefined ? String(values.notes) : null,
      };

      if (departmentIdForUpdate) {
        updateData.departmentId = departmentIdForUpdate;
      }
      if (municipalityIdForUpdate) {
        updateData.municipalityId = municipalityIdForUpdate;
      }

      await updateImmovable(initialProperty.id, updateData);
      onPropertyUpdated?.();
    },
    [
      initialProperty,
      extractAddress,
      getSelectedImmovableType,
      getDepartmentIdForUpdate,
      getMunicipalityIdForUpdate,
      updateImmovable,
      onPropertyUpdated,
    ]
  );

  // Helper: Manejar persistencia de propiedad
  const handlePropertyPersistence = useCallback(
    (values: any, shouldSaveToGarage: boolean) => {
      persistProperty({
        values,
        selectedIdx,
        icons,
        mode,
        initialProperty,
        origin,
        shouldSaveToGarage,
        onConfirm,
      });

      if (selectedIdx !== null && mode === 'edit' && initialProperty?.id) {
        const selectedIcon = icons[selectedIdx];
        if (selectedIcon) {
          const iconPath = extractIconPath(selectedIcon);
          savePropertyIcon(initialProperty.id, iconPath);
        }
      }
    },
    [persistProperty, selectedIdx, icons, mode, initialProperty, origin, onConfirm, extractIconPath, savePropertyIcon]
  );

  return {
    createNewProperty,
    updateExistingProperty,
    handlePropertyPersistence,
    getDepartmentIdForUpdate,
    getMunicipalityIdForUpdate,
  };
};
