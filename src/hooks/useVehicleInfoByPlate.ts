"use client";

import { useState, useCallback, useTransition } from "react";
import { VehicleInfoByPlate, CreateVehicleInput } from "@/core/entities/vehicle.entity";
import { getVehicleInfoByPlateAction } from "@/actions/vehicles/get-vehicle-info-by-plate.action";
import { mapVehicleInfoToCreateInputs } from "@/infraestructure/mappers/vehicle-info-by-plate.mappers";
import { Department, Municipality } from "@/core/entities/location.entity";
import { getCachedVehicleInfoByPlate, setCachedVehicleInfoByPlate } from "@/utils/entitiesCache";

interface VehicleInfoResult {
  info: VehicleInfoByPlate;
  createInputs?: CreateVehicleInput[]; // Opcional, se puede mapear después
  ownerDocument?: string; // Documento del primer propietario
}

interface UseVehicleInfoByPlateOptions {
  departments?: Department[];
  municipalitiesByDepartmentId?: Map<number, Municipality[]>;
}

export const useVehicleInfoByPlate = (options?: UseVehicleInfoByPlateOptions) => {
  const [data, setData] = useState<VehicleInfoByPlate | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const fetchVehicleInfo = useCallback(async (plate: string, municipality: string): Promise<VehicleInfoResult> => {
    const normalizedPlate = plate.trim().toUpperCase();
    if (!normalizedPlate) {
      throw new Error("Ingresa una placa válida");
    }

    if (!municipality?.trim()) {
      throw new Error("Selecciona un municipio válido");
    }

    const normalizedMunicipality = municipality
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    setError(null);

    return new Promise<VehicleInfoResult>((resolve, reject) => {
      startTransition(async () => {
        try {
          const cached = getCachedVehicleInfoByPlate(normalizedPlate, normalizedMunicipality);

          if (cached) {
            setData(cached);

            const ownerDocumentFromCache =
              cached.owners && cached.owners.length > 0 ? cached.owners[0].document : undefined;

            const departments = options?.departments ?? [];
            const municipalitiesByDepartmentId = options?.municipalitiesByDepartmentId ?? new Map<number, Municipality[]>();

            let createInputsFromCache: CreateVehicleInput[] | undefined;
            if (departments.length > 0) {
              createInputsFromCache = mapVehicleInfoToCreateInputs(
                cached,
                departments,
                municipalitiesByDepartmentId
              );
            }

            resolve({
              info: cached,
              createInputs: createInputsFromCache,
              ownerDocument: ownerDocumentFromCache,
            });
            return;
          }

          const result = await getVehicleInfoByPlateAction(normalizedPlate, municipality);
          
          if (result.success && result.data) {
            const info = result.data;
            setData(info);

            setCachedVehicleInfoByPlate(info, normalizedPlate, normalizedMunicipality);
            
            // Extraer el documento del primer propietario
            const ownerDocument = info.owners && info.owners.length > 0 ? info.owners[0].document : undefined;
            
            // Si hay departamentos y municipios disponibles, mapear ahora
            // Si no, se mapeará después cuando se carguen los municipios
            const departments = options?.departments ?? [];
            const municipalitiesByDepartmentId = options?.municipalitiesByDepartmentId ?? new Map();
            
            let createInputs: CreateVehicleInput[] | undefined;
            if (departments.length > 0) {
              createInputs = mapVehicleInfoToCreateInputs(info, departments, municipalitiesByDepartmentId);
            }
            
            resolve({ info, createInputs, ownerDocument });
          } else {
            const message = result.error ?? "No fue posible obtener la información del vehículo.";
            setError(message);
            reject(new Error(message));
          }
        } catch (e: any) {
          const message = e?.message ?? "No fue posible obtener la información del vehículo.";
          setError(message);
          reject(new Error(message));
        }
      });
    });
  }, [options?.departments, options?.municipalitiesByDepartmentId, startTransition]);

  return {
    data,
    loading: isPending,
    error,
    fetchVehicleInfo,
  };
};

