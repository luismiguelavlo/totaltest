import React, { useState, useEffect, memo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setLocation } from "@/store";
import { RootState } from "@/store/store";
import styles from "./../../../register/page.module.scss";
import { InputText } from "primereact/inputtext";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { locationSchema, type LocationFormData } from "../../schemas/location.schema";
import { useValidation } from "../../validation-context/ValidationContext";
import formStyles from "../../shared/Form.module.scss";
import { useLocation } from "@/hooks";
import { DepartmentModal, MunicipalityModal } from "./_components";

/**
 * Obtiene el placeholder para el input de municipios
 */
const getMunicipalityPlaceholder = (
  loadingMunicipalities: boolean,
  selectedDepartmentId: number | null
): string => {
  if (loadingMunicipalities) {
    return "Cargando municipios...";
  }
  if (!selectedDepartmentId) {
    return "Selecciona un departamento primero";
  }
  return "Municipio";
};

const LocationComponent = () => {
  const { setStepValid } = useValidation();
  const dispatch = useDispatch();
  
  // 🔧 FIX: Leer datos del Redux store para inicializar el formulario
  const reg = useSelector((state: RootState) => state.registration);
  
  // 🔧 FIX: Estado para controlar si ya se inicializó el formulario desde el store
  const [isInitialized, setIsInitialized] = useState(false);

  // Hook para gestionar departamentos y municipios
  const {
    departmentOptions,
    municipalityOptions,
    selectedDepartmentId,
    selectDepartment,
    loadingDepartments,
    loadingMunicipalities,
    errorDepartments,
    errorMunicipalities,
  } = useLocation();

  // 🔧 FIX: Inicializar valores desde Redux store
  const getInitialValues = (): LocationFormData => {
    const initialValues = {
      department: reg.departmentId > 0 ? reg.departmentId : 0,
      municipality: reg.municipalityId > 0 ? reg.municipalityId : 0,
    };
    
    return initialValues;
  };

  // React Hook Form con validación Zod
  const {
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isValid },
  } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: getInitialValues(),
  });

  const selectedDepartment = watch("department");
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [showMunicipalityModal, setShowMunicipalityModal] = useState(false);

  // 🔧 FIX: Inicializar formulario desde Redux store al montar
  // ✅ OPTIMIZADO: Con pre-renderizado, el componente se monta una vez
  // La sincronización bidireccional (formulario <-> Redux) mantiene los valores actualizados
  useEffect(() => {
    if (!isInitialized) {
      const initialValues = getInitialValues();
      reset(initialValues);
      
      // Si hay un departamento guardado, seleccionarlo en el hook
      if (initialValues.department > 0) {
        selectDepartment(initialValues.department);
      }
      
      setIsInitialized(true);
    }
    // Nota: No re-sincronizamos después de la inicialización porque:
    // 1. Los cambios del usuario se sincronizan con Redux en tiempo real (useEffect líneas 132-142)
    // 2. Si el usuario vuelve a un paso anterior, el formulario ya tiene los valores correctos
    // 3. Evitamos loops infinitos y conflictos entre sincronización bidireccional
  }, [isInitialized, reset, reg.departmentId, reg.municipalityId, selectDepartment]);

  // Sincronizar el hook useLocation con el formulario
  useEffect(() => {
    if (selectedDepartment && typeof selectedDepartment === "number") {
      if (selectedDepartmentId !== selectedDepartment) {
        selectDepartment(selectedDepartment);
      }
    }
  }, [selectedDepartment, selectedDepartmentId, selectDepartment]);

  // Limpiar municipio cuando cambia el departamento
  useEffect(() => {
    if (selectedDepartmentId === null) {
      setValue("municipality", 0);
    }
  }, [selectedDepartmentId, setValue]);

  // Actualizar el estado de validación cuando cambie
  useEffect(() => {
    setStepValid("location", isValid);
  }, [isValid, setStepValid]);

  const selectedMunicipality = watch("municipality");

  // Sincronizar cambios con Redux store
  useEffect(() => {
    if (selectedDepartment && typeof selectedDepartment === "number" && selectedDepartment > 0) {
      dispatch(setLocation({ departmentId: selectedDepartment }));
    }
  }, [selectedDepartment, dispatch]);

  useEffect(() => {
    if (selectedMunicipality && typeof selectedMunicipality === "number" && selectedMunicipality > 0) {
      dispatch(setLocation({ municipalityId: selectedMunicipality }));
    }
  }, [selectedMunicipality, dispatch]);

  const handleDepartmentChange = (departmentId: number | null) => {
    if (departmentId === null) {
      setValue("department", 0);
      setValue("municipality", 0);
      dispatch(setLocation({ departmentId: 0, municipalityId: 0 }));
    } else {
      setValue("department", departmentId);
      setValue("municipality", 0); // Limpiar municipio al cambiar departamento
      dispatch(setLocation({ departmentId, municipalityId: 0 }));
    }
  };

  const handleMunicipalityChange = (municipalityId: number | null) => {
    if (municipalityId === null) {
      setValue("municipality", 0);
      dispatch(setLocation({ municipalityId: 0 }));
    } else {
      setValue("municipality", municipalityId);
      dispatch(setLocation({ municipalityId }));
    }
  };

  // Obtener el label del departamento seleccionado
  const selectedDepartmentLabel = departmentOptions.find(
    (opt) => opt.value === selectedDepartment
  )?.label ?? "";

  // Obtener el label del municipio seleccionado
  const selectedMunicipalityLabel = municipalityOptions.find(
    (opt) => opt.value === selectedMunicipality
  )?.label ?? "";

  return (
    <div className={styles.formContainer}>
      <p className={styles.subtitle}>Selecciona tu departamento y municipio de residencia para brindarte la mejor experiencia de eventos y alertas</p>
      
      <div className={formStyles.field}>
        <Controller
          name="department"
          control={control}
          render={({ field }) => (
            <>
              <InputText
                className={styles.inputDropdown}
                placeholder={loadingDepartments ? "Cargando departamentos..." : "Departamento"}
                value={selectedDepartmentLabel}
                onClick={() => setShowDepartmentModal(true)}
                readOnly
                disabled={loadingDepartments}
                style={{ cursor: loadingDepartments ? "not-allowed" : "pointer" }}
              />
              <DepartmentModal
                visible={showDepartmentModal}
                onHide={() => setShowDepartmentModal(false)}
                onSelect={(departmentId) => {
                  field.onChange(departmentId);
                  handleDepartmentChange(departmentId);
                }}
                options={departmentOptions}
                loading={loadingDepartments}
              />
            </>
          )}
        />
        {errors.department && (
          <span className={formStyles.errorMessage}>{errors.department.message}</span>
        )}
        {errorDepartments && (
          <span className={formStyles.errorMessage}>{errorDepartments}</span>
        )}
      </div>

      <div className={formStyles.field}>
        <Controller
          name="municipality"
          control={control}
          render={({ field }) => (
            <>
              <InputText
                className={styles.inputDropdown}
                placeholder={getMunicipalityPlaceholder(loadingMunicipalities, selectedDepartmentId)}
                value={selectedMunicipalityLabel}
                onClick={() => setShowMunicipalityModal(true)}
                readOnly
                disabled={!selectedDepartmentId || loadingMunicipalities || municipalityOptions.length === 0}
                style={{ cursor: (!selectedDepartmentId || loadingMunicipalities || municipalityOptions.length === 0) ? "not-allowed" : "pointer" }}
              />
              <MunicipalityModal
                visible={showMunicipalityModal}
                onHide={() => setShowMunicipalityModal(false)}
                onSelect={(municipalityId) => {
                  field.onChange(municipalityId);
                  handleMunicipalityChange(municipalityId);
                }}
                options={municipalityOptions}
                loading={loadingMunicipalities}
              />
            </>
          )}
        />
        {errors.municipality && (
          <span className={formStyles.errorMessage}>{errors.municipality.message}</span>
        )}
        {errorMunicipalities && (
          <span className={formStyles.errorMessage}>{errorMunicipalities}</span>
        )}
      </div>
    </div>
  );
};

// ✅ OPTIMIZADO: Memoizar componente para evitar re-renders innecesarios
// Solo se re-renderiza cuando cambian los datos del Redux store que usa (useSelector)
// o cuando cambian los datos del hook useLocation
export const Location = memo(LocationComponent);
