/**
 * Hook para gestionar vehículos en Redux
 *
 * Proporciona acceso al estado de vehículos y acciones para
 * agregar, actualizar, eliminar y modificar fechas de vigencia.
 *
 * @module Hooks
 * @since 1.0.0
 *
 * @example
 * ```typescript
 * const { vehicles, add, remove, updateValidityDate } = useVehicles();
 *
 * // Agregar vehículo
 * add({ id: '1', plate: 'ABC123', ... });
 *
 * // Actualizar fecha de vigencia
 * updateValidityDate('vehicleId', 'validityId', '2025-12-31');
 * ```
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { addVehicle, removeVehicle, updateVehicle, updateVehicleValidityDate, setVehicles } from '@/store/vehicles/vehiclesSlice';
import { VehicleData } from '@/types/validity.types';

export const useVehicles = () => {
  const dispatch = useDispatch();
  const vehicles = useSelector((s: RootState) => s.vehicles.items);

  const add = useCallback((v: VehicleData) => dispatch(addVehicle(v)), [dispatch]);
  const update = useCallback((v: VehicleData) => dispatch(updateVehicle(v)), [dispatch]);
  const remove = useCallback((id: string) => dispatch(removeVehicle(id)), [dispatch]);
  const updateValidityDate = useCallback(
    (vehicleId: string, validityId: string, date: string, manual?: boolean) =>
      dispatch(updateVehicleValidityDate({ vehicleId, validityId, date, manual })),
    [dispatch]
  );
  const set = useCallback((vehicles: VehicleData[]) => dispatch(setVehicles(vehicles)), [dispatch]);
  const append = useCallback((newVehicles: VehicleData[]) => {
    // Agregar vehículos sin duplicados (por ID)
    const existingIds = new Set(vehicles.map(v => v.id));
    const uniqueNewVehicles = newVehicles.filter(v => !existingIds.has(v.id));
    if (uniqueNewVehicles.length > 0) {
      dispatch(setVehicles([...vehicles, ...uniqueNewVehicles]));
    }
  }, [dispatch, vehicles]);

  return { vehicles, add, update, remove, updateValidityDate, set, append };
};


