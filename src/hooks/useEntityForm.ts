"use client";

import { useForm, UseFormReturn, FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect } from "react";
import { vehicleSchema, propertySchema } from "@/schemas/entity.schema";
import { buildDefaultValues } from "@/helpers/entity-defaults.helper";
import { AddEntityType, SheetMode } from "@/types/entityTypes";
import { VehicleData, PropertyData } from "@/types/validity.types";
import { Municipality } from "@/core/entities/location.entity";

/**
 * Props para el hook useEntityForm
 */
interface UseEntityFormProps {
  type: AddEntityType;
  mode: SheetMode;
  initialVehicle?: VehicleData;
  initialProperty?: PropertyData;
  selectedDepartmentId: number | null;
  selectDepartment: (departmentId: number | null) => void;
  municipalities: Municipality[];
}

/**
 * Tipo de valores del formulario (union de vehicle y property)
 */
type FormValues = Record<string, any>;

/**
 * Retorno del hook useEntityForm
 */
interface UseEntityFormReturn {
  control: UseFormReturn<FormValues>["control"];
  handleSubmit: UseFormReturn<FormValues>["handleSubmit"];
  setValue: UseFormReturn<FormValues>["setValue"];
  reset: UseFormReturn<FormValues>["reset"];
  getValues: UseFormReturn<FormValues>["getValues"];
  watch: UseFormReturn<FormValues>["watch"];
  errors: FieldErrors<FormValues>;
  isValid: boolean;
  initializeForm: () => void;
}

/**
 * Hook para manejar el formulario de entidades (vehículos y propiedades)
 * 
 * Encapsula toda la lógica de React Hook Form incluyendo:
 * - Setup del formulario con validación Zod
 * - Inicialización y reset
 * - Sincronización con hook de location
 * - Establecimiento de valores en modo edición
 * 
 * @param props - Propiedades del hook
 * @returns Objeto con control, handlers y estado del formulario
 * 
 * @example
 * ```tsx
 * const form = useEntityForm({
 *   type: "vehicle",
 *   mode: "create",
 *   selectedDepartmentId,
 *   selectDepartment,
 *   municipalities
 * });
 * 
 * <form onSubmit={form.handleSubmit(onSubmit)}>
 *   <Controller name="plate" control={form.control} ... />
 * </form>
 * ```
 */
export const useEntityForm = ({
  type,
  mode,
  initialVehicle,
  initialProperty,
  selectedDepartmentId,
  selectDepartment,
  municipalities,
}: UseEntityFormProps): UseEntityFormReturn => {
  const formSchema = type === "vehicle" ? vehicleSchema : propertySchema;
  const defaultValues = buildDefaultValues(type, mode, initialVehicle, initialProperty);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    getValues,
    watch,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: defaultValues as any,
    mode: "onChange",
    shouldUnregister: true,
  });

  // Helper: Establecer valores de propiedad en modo edición
  const setPropertyEditValues = useCallback(
    (currentDefaultValues: any) => {
      if (!currentDefaultValues.nickname && !currentDefaultValues.address) {
        return;
      }

      if (currentDefaultValues.nickname) {
        setValue("nickname", currentDefaultValues.nickname, { shouldDirty: false });
      }
      if (currentDefaultValues.address) {
        setValue("address", currentDefaultValues.address, { shouldDirty: false });
      }
    },
    [setValue]
  );

  // Helper: Inicializar formulario al abrir el dialog
  const initializeForm = useCallback(() => {
    const currentDefaultValues = buildDefaultValues(type, mode, initialVehicle, initialProperty);

    reset(currentDefaultValues as any, {
      keepErrors: false,
      keepDirty: false,
      keepTouched: false,
      keepValues: false,
    });

    const isPropertyEditMode = type === "property" && mode === "edit" && initialProperty;
    if (isPropertyEditMode) {
      setPropertyEditValues(currentDefaultValues);
    }
  }, [type, mode, initialVehicle, initialProperty, reset, setPropertyEditValues]);

  // Sincronizar el departamento del formulario con el hook de location
  const departmentValue = watch("department");
  useEffect(() => {
    if (type === "property" && departmentValue && typeof departmentValue === "number") {
      // Si el formulario tiene un departamento seleccionado, sincronizar con el hook
      if (selectedDepartmentId !== departmentValue) {
        selectDepartment(departmentValue);
      }
    }
  }, [departmentValue, type, selectedDepartmentId, selectDepartment]);

  // Helper: Normalizar nombre de municipio para comparación (eliminar acentos, convertir a minúsculas)
  const normalizeMunicipalityName = useCallback((name: string): string => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }, []);

  // Cuando se cargan los municipios, buscar y establecer el municipio inicial en modo edición
  const cityValue = watch("city");
  useEffect(() => {
    // Verificar condiciones básicas
    const isPropertyEditMode = type === "property" && mode === "edit";
    if (!isPropertyEditMode || !initialProperty) {
      return;
    }

    // Verificar que el departamento esté seleccionado y los municipios estén cargados
    if (!selectedDepartmentId || municipalities.length === 0) {
      return;
    }

    // Obtener el nombre de la ciudad desde initialProperty
    const initialCityName = initialProperty?.meta?.city;
    if (!initialCityName || typeof initialCityName !== "string") {
      return;
    }

    // Normalizar el nombre de la ciudad para comparación
    const normalizedInitialCity = normalizeMunicipalityName(initialCityName);

    // Buscar el municipio por nombre normalizado
    const foundMunicipality = municipalities.find((m) => {
      const normalizedMunicipalityName = normalizeMunicipalityName(m.name);
      return normalizedMunicipalityName === normalizedInitialCity;
    });

    if (!foundMunicipality) {
      return;
    }

    // Establecer el municipio si se encontró y no está ya establecido
    if (cityValue !== foundMunicipality.id) {
      setValue("city", foundMunicipality.id, { shouldDirty: false });
    }
  }, [
    municipalities,
    type,
    mode,
    initialProperty,
    setValue,
    cityValue,
    selectedDepartmentId,
    normalizeMunicipalityName,
  ]);

  return {
    control,
    handleSubmit,
    setValue,
    reset,
    getValues,
    watch,
    errors,
    isValid,
    initializeForm,
  };
};

