"use client";

import { useState, useEffect, useCallback, useMemo, useTransition } from "react";
import { Department, Municipality, DepartmentOption, MunicipalityOption } from "@/core/entities/location.entity";
import { getDepartmentsAction } from "@/actions/location/get-departments.action";
import { getMunicipalitiesAction } from "@/actions/location/get-municipalities.action";
import { mapDepartmentsToOptions, mapMunicipalitiesToOptions } from "@/infraestructure/mappers/location.mappers";

// ✅ Refs compartidos a nivel de módulo para evitar llamadas duplicadas
const departmentsLoadedRef = { current: false };
const fetchingDepartmentsRef = { current: false };
// ✅ Ref compartido para almacenar los departamentos cargados (solución al problema de instancias múltiples)
const sharedDepartmentsRef = { current: [] as Department[] };

/**
 * Estado del hook useLocation
 *
 * @public
 */
interface UseLocationState {
  /** Lista de departamentos */
  departments: Department[];
  /** Lista de municipios del departamento seleccionado */
  municipalities: Municipality[];
  /** ID del departamento seleccionado */
  selectedDepartmentId: number | null;
  /** Estado de carga de departamentos */
  loadingDepartments: boolean;
  /** Estado de carga de municipios */
  loadingMunicipalities: boolean;
  /** Error al cargar departamentos */
  errorDepartments: string | null;
  /** Error al cargar municipios */
  errorMunicipalities: string | null;
}

/**
 * Retorno del hook useLocation
 *
 * @public
 */
interface UseLocationReturn extends UseLocationState {
  /** Opciones de departamentos para dropdowns */
  departmentOptions: DepartmentOption[];
  /** Opciones de municipios para dropdowns */
  municipalityOptions: MunicipalityOption[];
  /** Función para seleccionar un departamento */
  selectDepartment: (departmentId: number | null) => void;
  /** Función para recargar los departamentos */
  refetchDepartments: () => Promise<void>;
  /** Función para recargar los municipios */
  refetchMunicipalities: () => Promise<void>;
}

/**
 * Opciones para el hook useLocation
 */
interface UseLocationOptions {
  /** Departamentos pre-cargados desde el servidor */
  initialDepartments?: Department[];
}

/**
 * Hook personalizado para gestionar departamentos y municipios de Colombia.
 *
 * Este hook proporciona funcionalidad completa para:
 * - Cargar y gestionar departamentos
 * - Cargar municipios basados en el departamento seleccionado
 * - Convertir entidades a opciones para dropdowns
 * - Manejar estados de carga y errores
 *
 * @public
 * @example
 * ```tsx
 * const {
 *   departmentOptions,
 *   municipalityOptions,
 *   selectedDepartmentId,
 *   selectDepartment,
 *   loadingDepartments,
 *   loadingMunicipalities
 * } = useLocation();
 *
 * return (
 *   <div>
 *     <Dropdown
 *       options={departmentOptions}
 *       value={selectedDepartmentId}
 *       onChange={(e) => selectDepartment(e.value)}
 *       placeholder="Selecciona un departamento"
 *     />
 *     <Dropdown
 *       options={municipalityOptions}
 *       disabled={!selectedDepartmentId || loadingMunicipalities}
 *       placeholder="Selecciona un municipio"
 *     />
 *   </div>
 * );
 * ```
 */
export const useLocation = (options: UseLocationOptions = {}): UseLocationReturn => {
  const { initialDepartments = [] } = options;
  
  // Inicializar con departamentos del servidor si están disponibles
  const [departments, setDepartments] = useState<Department[]>(() => {
    if (initialDepartments.length > 0) {
      // Marcar como cargados y guardar en ref compartido
      departmentsLoadedRef.current = true;
      sharedDepartmentsRef.current = initialDepartments;
      return initialDepartments;
    }
    return sharedDepartmentsRef.current.length > 0 ? sharedDepartmentsRef.current : [];
  });
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [loadingDepartments, setLoadingDepartments] = useState<boolean>(false);
  const [loadingMunicipalities, setLoadingMunicipalities] = useState<boolean>(false);
  const [errorDepartments, setErrorDepartments] = useState<string | null>(null);
  const [errorMunicipalities, setErrorMunicipalities] = useState<string | null>(null);
  const [isPendingDepartments, startTransitionDepartments] = useTransition();
  const [isPendingMunicipalities, startTransitionMunicipalities] = useTransition();

  /**
   * Carga todos los departamentos desde la API
   */
  const fetchDepartments = useCallback(async () => {
    // ✅ Evitar llamadas redundantes (compartido a nivel de módulo)
    if (departmentsLoadedRef.current) {
      // ✅ Si ya están cargados pero el estado local está vacío, copiar desde el ref compartido
      if (departments.length === 0 && sharedDepartmentsRef.current.length > 0) {
        setDepartments(sharedDepartmentsRef.current);
      }
      return;
    }
    
    // ✅ Evitar múltiples llamadas simultáneas
    if (fetchingDepartmentsRef.current) {
      return;
    }
    
    fetchingDepartmentsRef.current = true;
    setLoadingDepartments(true);
    setErrorDepartments(null);
    
    startTransitionDepartments(async () => {
      try {
        const result = await getDepartmentsAction();
        
        if (!result.success || !result.data) {
          const errorMessage = result.error ?? "Error al cargar departamentos";
          setErrorDepartments(errorMessage);
          departmentsLoadedRef.current = false; // Permitir reintento en caso de error
          sharedDepartmentsRef.current = []; // Limpiar ref compartido en caso de error
          return;
        }
        
        const data = result.data;
        // ✅ Guardar en el ref compartido para que otras instancias puedan acceder
        sharedDepartmentsRef.current = data;
        setDepartments(data);
        departmentsLoadedRef.current = true;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Error al cargar departamentos";
        setErrorDepartments(errorMessage);
        departmentsLoadedRef.current = false; // Permitir reintento en caso de error
        sharedDepartmentsRef.current = []; // Limpiar ref compartido en caso de error
      } finally {
        setLoadingDepartments(false);
        fetchingDepartmentsRef.current = false;
      }
    });
  }, [startTransitionDepartments, departments.length]);

  /**
   * Carga los municipios de un departamento específico
   */
  const fetchMunicipalities = useCallback(async (departmentId: number) => {
    setLoadingMunicipalities(true);
    setErrorMunicipalities(null);
    
    startTransitionMunicipalities(async () => {
      try {
        const result = await getMunicipalitiesAction(departmentId);
        
        if (!result.success || !result.data) {
          const errorMessage = result.error ?? "Error al cargar municipios";
          setErrorMunicipalities(errorMessage);
          setMunicipalities([]); // Limpiar municipios en caso de error
          return;
        }
        
        setMunicipalities(result.data);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Error al cargar municipios";
        setErrorMunicipalities(errorMessage);
        setMunicipalities([]); // Limpiar municipios en caso de error
      } finally {
        setLoadingMunicipalities(false);
      }
    });
  }, [startTransitionMunicipalities]);

  /**
   * Selecciona un departamento y carga sus municipios
   */
  const selectDepartment = useCallback((departmentId: number | null) => {
    setSelectedDepartmentId(departmentId);
    setMunicipalities([]); // Limpiar municipios anteriores
    
    if (departmentId !== null) {
      fetchMunicipalities(departmentId);
    }
  }, [fetchMunicipalities]);

  /**
   * Recarga los departamentos
   */
  const refetchDepartments = useCallback(async () => {
    departmentsLoadedRef.current = false;
    fetchingDepartmentsRef.current = false;
    sharedDepartmentsRef.current = []; // Limpiar ref compartido al recargar
    await fetchDepartments();
  }, [fetchDepartments]);

  /**
   * Recarga los municipios del departamento seleccionado
   */
  const refetchMunicipalities = useCallback(async () => {
    if (selectedDepartmentId !== null) {
      await fetchMunicipalities(selectedDepartmentId);
    }
  }, [selectedDepartmentId, fetchMunicipalities]);

  // ✅ Cargar departamentos solo una vez (compartido a nivel de módulo)
  useEffect(() => {
    // ✅ Si ya están cargados en el ref compartido pero el estado local está vacío, copiar desde el ref
    if (departmentsLoadedRef.current && departments.length === 0 && sharedDepartmentsRef.current.length > 0) {
      setDepartments(sharedDepartmentsRef.current);
      return;
    }
    
    // ✅ Si no están cargados, cargarlos
    if (!departmentsLoadedRef.current && !fetchingDepartmentsRef.current) {
      fetchDepartments();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Convertir departamentos a opciones para dropdowns
  const departmentOptions = useMemo(() => {
    return mapDepartmentsToOptions(departments);
  }, [departments]);

  // Convertir municipios a opciones para dropdowns
  const municipalityOptions = useMemo(() => {
    return mapMunicipalitiesToOptions(municipalities);
  }, [municipalities]);

  return {
    departments,
    municipalities,
    selectedDepartmentId,
    loadingDepartments: loadingDepartments === true || isPendingDepartments === true,
    loadingMunicipalities: loadingMunicipalities === true || isPendingMunicipalities === true,
    errorDepartments,
    errorMunicipalities,
    departmentOptions,
    municipalityOptions,
    selectDepartment,
    refetchDepartments,
    refetchMunicipalities,
  };
};

