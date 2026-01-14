/**
 * Hook para gestionar propiedades/inmuebles en Redux
 *
 * Proporciona acceso al estado de propiedades y acciones para
 * agregar, actualizar, eliminar y modificar fechas de vigencia.
 *
 * @module Hooks
 * @since 1.0.0
 *
 * @example
 * ```typescript
 * const { properties, add, remove, updateValidityDate } = useProperties();
 *
 * // Agregar propiedad
 * add({ id: '1', propertyName: 'Mi Casa', ... });
 *
 * // Actualizar fecha de vigencia
 * updateValidityDate('propertyId', 'validityId', '2025-12-31');
 * ```
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addProperty, removeProperty, updateProperty, updatePropertyValidityDate } from '@/store/properties/propertiesSlice';
import { selectImmovables } from '@/store/properties/propertiesSlice.selectors';
import { PropertyData } from '@/types/validity.types';

export const useProperties = () => {
  const dispatch = useDispatch();
  // Usar selector memoizado para obtener entidades con Date objects
  const properties = useSelector(selectImmovables);

  const add = useCallback((p: PropertyData) => dispatch(addProperty(p)), [dispatch]);
  const update = useCallback((p: PropertyData) => dispatch(updateProperty(p)), [dispatch]);
  const remove = useCallback((id: string) => dispatch(removeProperty(id)), [dispatch]);
  const updateValidityDate = useCallback(
    (propertyId: string, validityId: string, date: string, manual?: boolean) =>
      dispatch(updatePropertyValidityDate({ propertyId, validityId, date, manual })),
    [dispatch]
  );

  return { properties, add, update, remove, updateValidityDate };
};


