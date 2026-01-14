"use client";

import React, { useMemo, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navbar } from "@/components/commons/navbar/Navbar";
import styles from "./page.module.scss";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { useToast } from "@/contexts/ToastProvider";
import { useUserProfile, useLocation } from "@/hooks";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "@/app/(auth)/_components/shared/dropdownStyles";
import { UpdateUserProfileInput } from "@/core/entities/auth.entity";
import { DepartmentOption, MunicipalityOption } from "@/core/entities/location.entity";
import { useDispatch } from "react-redux";
import { AppDispatch } from "@/store/store";
import { updateUser } from "@/store/slices/auth.slice";

interface DropdownOption {
  label: string;
  value: string;
}

// Esquema de validación con Zod
// ✨ ACTUALIZADO: Permite múltiples palabras en nombre y apellido (ej: "Juan Carlos", "García López")
const profileSchema = z.object({
  name: z
    .string()
    .min(1, "El nombre es requerido")
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(100, "El nombre no puede exceder 100 caracteres") // ✨ Aumentado de 50 a 100 para permitir nombres completos
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/, "El nombre solo puede contener letras y espacios"),
  lastName: z
    .string()
    .min(1, "El apellido es requerido")
    .min(2, "El apellido debe tener al menos 2 caracteres")
    .max(100, "El apellido no puede exceder 100 caracteres") // ✨ Aumentado de 50 a 100 para permitir apellidos completos
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/, "El apellido solo puede contener letras y espacios"),
  phone: z
    .string()
    .min(1, "El teléfono es requerido")
    .min(10, "El teléfono debe tener 10 dígitos")
    .max(10, "El teléfono debe tener 10 dígitos")
    .regex(/^\d{10}$/, "El teléfono debe tener exactamente 10 dígitos numéricos"),
  department: z
    .number()
    .min(1, "Debe seleccionar un departamento"),
  municipality: z
    .number()
    .min(1, "Debe seleccionar un municipio"),
  email: z
    .string()
    .min(1, "El correo electrónico es requerido")
    .email("Debe ingresar un correo electrónico válido"),
  documentType: z
    .string()
    .min(1, "Debe seleccionar un tipo de documento"),
  documentNumber: z
    .string()
    .min(1, "El número de documento es requerido")
    .min(5, "El número de documento debe tener al menos 5 caracteres")
    .max(20, "El número de documento no puede exceder 20 caracteres")
    .regex(/^[0-9A-Za-z-]+$/, "El número de documento solo puede contener números, letras y guiones"),
});

type ProfileFormData = z.infer<typeof profileSchema>;

/**
 * Convierte el nombre de un departamento (del backend) a su ID (de la API)
 * Si no se encuentra, retorna null
 */
const findDepartmentIdByName = (departmentName: string, departments: DepartmentOption[]): number | null => {
  if (!departmentName) return null;
  const normalized = departmentName.toLowerCase().trim();
  const found = departments.find(
    dept => dept.label.toLowerCase().trim() === normalized
  );
  return found ? found.value : null;
};

/**
 * Convierte el nombre de un municipio (del backend) a su ID (de la API)
 * Si no se encuentra, retorna null
 */
const findMunicipalityIdByName = (municipalityName: string, municipalities: MunicipalityOption[]): number | null => {
  if (!municipalityName) return null;
  const normalized = municipalityName.toLowerCase().trim();
  const found = municipalities.find(
    mun => mun.label.toLowerCase().trim() === normalized
  );
  return found ? found.value : null;
};

const documentTypes = [
  { label: "Cédula de ciudadanía", value: "cedula" },
  { label: "Tarjeta de identidad", value: "tarjeta" },
  { label: "Cédula de extranjería", value: "extranjeria" },
  { label: "Pasaporte", value: "pasaporte" },
  { label: "Permiso especial de permanencia", value: "pep" },
];

// Componente para el template de items del dropdown
const DropdownItemTemplate = (option: DropdownOption) => (
  <div style={DROPDOWN_ITEM_STYLE}>
    {option.label}
  </div>
);

/**
 * Mapea el tipo de documento del backend (CC, TI, etc.) al valor del formulario
 */
const mapDocumentTypeToForm = (backendType?: string): string => {
  if (!backendType) return "cedula";
  const mapping: Record<string, string> = {
    "CC": "cedula",
    "TI": "tarjeta",
    "CE": "extranjeria",
    "PA": "pasaporte",
    "PEP": "pep",
  };
  return mapping[backendType.toUpperCase()] ?? "cedula";
};

/**
 * Obtiene nombre y apellido del perfil
 * ✨ ACTUALIZADO: Usa firstName y lastName directamente si están disponibles,
 * de lo contrario divide fullName como fallback
 */
const getNameAndLastName = (profile: { fullName: string; firstName?: string; lastName?: string }): { name: string; lastName: string } => {
  // ✨ NUEVO: Prioridad 1: Usar firstName y lastName directamente si están disponibles
  if (profile.firstName || profile.lastName) {
    return {
      name: profile.firstName?.trim() ?? "",
      lastName: profile.lastName?.trim() ?? "",
    };
  }

  // Fallback: Dividir fullName si firstName/lastName no están disponibles
  const parts = profile.fullName.trim().split(/\s+/);
  if (parts.length === 0) return { name: "", lastName: "" };
  if (parts.length === 1) return { name: parts[0], lastName: "" };
  const name = parts[0];
  const lastName = parts.slice(1).join(" ");
  return { name, lastName };
};


const EditProfilePage = () => {
  const router = useRouter();
  const { show } = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const { profile, loading: profileLoading, fetchProfile, updateProfile } = useUserProfile();
  
  // Hook para gestionar departamentos y municipios
  const {
    departmentOptions,
    municipalityOptions,
    selectedDepartmentId,
    selectDepartment,
    loadingDepartments,
    loadingMunicipalities,
  } = useLocation();
  
  // Ref para trackear si el formulario ya fue inicializado
  const hasInitializedRef = useRef(false);
  
  const {
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isValid, dirtyFields, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      lastName: "",
      phone: "",
      department: 0,
      municipality: 0,
      email: "",
      documentType: "cedula",
      documentNumber: "",
    },
    mode: "onChange",
  });

  const selectedDepartment = watch("department");
  const watchedName = watch("name");
  const watchedLastName = watch("lastName");
  const watchedPhone = watch("phone");
  const watchedDepartment = watch("department");
  const watchedMunicipality = watch("municipality");

  // Sincronizar el hook useLocation con el formulario
  useEffect(() => {
    if (selectedDepartment && typeof selectedDepartment === "number" && selectedDepartment > 0) {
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

  // ✅ Cargar perfil solo una vez al montar (el hook ya maneja la lógica de evitar duplicados)
  useEffect(() => {
    fetchProfile().catch((error: unknown) => {
      show({
        severity: 'error',
        summary: 'Error al cargar perfil',
        detail: (error instanceof Error ? error.message : 'No se pudo cargar la información del perfil. Por favor intenta nuevamente.'),
        life: 5000,
      });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


  // Actualizar formulario solo en la carga inicial del perfil
  // No hacer reset completo después de actualizaciones para mantener UX
  useEffect(() => {
    if (profile && !hasInitializedRef.current && departmentOptions.length > 0) {
      const { name, lastName } = getNameAndLastName(profile);
      const docType = mapDocumentTypeToForm(profile.documentType);

      // ✅ Usar departmentId directamente del backend si está disponible
      // Si no, buscar por nombre como fallback
      let departmentId: number | null = null;
      if (profile.departmentId) {
        // Verificar que el ID existe en las opciones
        const deptExists = departmentOptions.find(d => d.value === profile.departmentId);
        if (deptExists) {
          departmentId = profile.departmentId;
        } else {
          // Fallback: buscar por nombre
          departmentId = findDepartmentIdByName(profile.department, departmentOptions);
        }
      } else {
        // Fallback: buscar por nombre
        departmentId = findDepartmentIdByName(profile.department, departmentOptions);
      }
      
      // Si encontramos el departamento, cargar sus municipios
      if (departmentId) {
        selectDepartment(departmentId);
      }

      // Asegurar que documentNumber tenga el valor del perfil
      const documentNumberValue = profile.documentNumber ?? "";
      
      const resetValues = {
        name,
        lastName,
        phone: profile.phoneNumber ?? "",
        department: departmentId ?? 0,
        municipality: 0, // Se establecerá después cuando se carguen los municipios
        email: profile.email ?? "",
        documentType: docType,
        documentNumber: documentNumberValue,
      };
      
      reset(resetValues);
      
      // ✅ Asegurar que documentNumber se establezca correctamente después del reset
      if (documentNumberValue) {
        // Usar setTimeout para asegurar que el reset se complete primero
        setTimeout(() => {
          setValue("documentNumber", documentNumberValue, { shouldDirty: false });
        }, 0);
      }
      
      hasInitializedRef.current = true;
    }
  }, [profile, reset, departmentOptions, selectDepartment]);

  // ✅ NUEVO: Establecer el municipio cuando se carguen los municipios y tengamos el municipalityId
  useEffect(() => {
    if (
      profile?.municipalityId && 
      municipalityOptions.length > 0 && 
      hasInitializedRef.current &&
      selectedDepartmentId === profile.departmentId
    ) {
      // Verificar que el municipalityId existe en las opciones
      const munExists = municipalityOptions.find(m => m.value === profile.municipalityId);
      if (munExists) {
        setValue("municipality", profile.municipalityId, { shouldDirty: false });
      } else {
        // Fallback: buscar por nombre
        const munId = findMunicipalityIdByName(profile.municipality ?? "", municipalityOptions);
        if (munId) {
          setValue("municipality", munId, { shouldDirty: false });
        }
      }
    }
  }, [profile, municipalityOptions, selectedDepartmentId, setValue]);

  // ✅ Asegurar que documentNumber se muestre correctamente cuando el perfil se carga
  useEffect(() => {
    const currentValue = watch("documentNumber");
    
    if (profile?.documentNumber && hasInitializedRef.current) {
      // Si el campo está vacío pero el perfil tiene valor, actualizarlo
      if (!currentValue && profile.documentNumber) {
        setValue("documentNumber", profile.documentNumber, { shouldDirty: false });
      }
    }
  }, [profile?.documentNumber, setValue, watch]);

  const handleDepartmentChange = (value: number | null) => {
    setValue("department", value ?? 0);
    setValue("municipality", 0);
    if (value) {
      selectDepartment(value);
    }
  };

  // ✅ Verificar si hay cambios en los campos editables
  const hasEditableChanges = useMemo(() => {
    return !!(
      dirtyFields.name || 
      dirtyFields.lastName || 
      dirtyFields.phone || 
      dirtyFields.department || 
      dirtyFields.municipality
    );
  }, [dirtyFields.name, dirtyFields.lastName, dirtyFields.phone, dirtyFields.department, dirtyFields.municipality]);

  // ✅ Verificar que todos los campos requeridos tengan valores válidos
  const areRequiredFieldsValid = useMemo(() => {
    // Validar nombre: debe tener al menos 2 caracteres y no estar vacío
    const nameValue = watchedName?.trim() ?? "";
    const nameValid = nameValue.length >= 2;
    
    // Validar apellido: debe tener al menos 2 caracteres y no estar vacío
    const lastNameValue = watchedLastName?.trim() ?? "";
    const lastNameValid = lastNameValue.length >= 2;
    
    // Validar teléfono: debe tener exactamente 10 dígitos y no estar vacío
    const phoneValue = watchedPhone?.trim() ?? "";
    const phoneValid = phoneValue.length === 10 && /^\d{10}$/.test(phoneValue);
    
    // Validar departamento: debe ser mayor a 0 y no estar vacío
    const departmentValid = !!(watchedDepartment && typeof watchedDepartment === "number" && watchedDepartment > 0);
    
    // Validar municipio: debe ser mayor a 0 y no estar vacío
    const municipalityValid = !!(watchedMunicipality && typeof watchedMunicipality === "number" && watchedMunicipality > 0);
    
    return nameValid && lastNameValid && phoneValid && departmentValid && municipalityValid;
  }, [watchedName, watchedLastName, watchedPhone, watchedDepartment, watchedMunicipality]);

  const onSubmit = async (data: ProfileFormData) => {
    try {
      // ✅ IMPORTANTE: El backend requiere que se envíen TODOS los campos, incluso si solo cambió uno
      // Construir objeto con todos los campos del formulario
      const updateData: UpdateUserProfileInput = {
        firstName: data.name.trim(),
        lastName: data.lastName.trim(), // trim() ya retorna "" si el string está vacío
        phoneNumber: data.phone,
        departmentId: data.department > 0 ? data.department : undefined,
        municipalityId: data.municipality > 0 ? data.municipality : undefined,
      };

      // Trackear qué campos se modificaron para actualizar solo esos en el formulario
      const modifiedFields = {
        name: dirtyFields.name,
        lastName: dirtyFields.lastName,
        phone: dirtyFields.phone,
        department: dirtyFields.department,
        municipality: dirtyFields.municipality,
      };

      // Validar que haya al menos un campo modificado
      if (!modifiedFields.name && !modifiedFields.lastName && !modifiedFields.phone && 
          !modifiedFields.department && !modifiedFields.municipality) {
        show({
          severity: 'info',
          summary: 'Sin cambios',
          detail: 'No se han realizado cambios en el perfil.',
          life: 3000
        });
        return;
      }
      
      // Actualizar perfil usando el hook (actualiza solo campos modificados en el estado)
      const updatedProfile = await updateProfile(updateData);
      
      // ✅ ACTUALIZAR REDUX: Actualizar el usuario en Redux para reflejar cambios en tiempo real
      // Esto permite que otros componentes (como GeneralClient) vean el cambio inmediatamente
      dispatch(updateUser(updatedProfile));
      
      // ✅ IMPORTANTE: Actualizar los defaultValues del formulario con los valores actualizados
      // Esto permite que React Hook Form detecte correctamente los cambios en futuras modificaciones
      const { name: updatedName, lastName: updatedLastName } = getNameAndLastName(updatedProfile);
      const docType = mapDocumentTypeToForm(updatedProfile.documentType);
      
      // Obtener el departmentId y municipalityId actualizados
      const updatedDepartmentId = updatedProfile.departmentId ?? 0;
      const updatedMunicipalityId = updatedProfile.municipalityId ?? 0;
      
      // Si cambió el departamento, actualizar el hook useLocation
      if (modifiedFields.department && updatedProfile.departmentId) {
        selectDepartment(updatedProfile.departmentId);
      }
      
      // ✅ Resetear el formulario con los nuevos valores como defaultValues
      // Esto actualiza tanto los valores actuales como los defaultValues para comparaciones futuras
      reset({
        name: updatedName,
        lastName: updatedLastName,
        phone: updatedProfile.phoneNumber ?? "",
        department: updatedDepartmentId,
        municipality: updatedMunicipalityId,
        email: updatedProfile.email ?? "",
        documentType: docType,
        documentNumber: updatedProfile.documentNumber ?? "",
      }, {
        keepDefaultValues: false, // Actualizar los defaultValues con los nuevos valores
        keepValues: true, // Mantener los valores actuales (aunque sean iguales)
        keepDirty: false, // Limpiar el estado dirty
        keepErrors: false, // Limpiar errores
        keepIsSubmitted: false, // Limpiar estado de submitted
        keepTouched: false, // Limpiar estado de touched
        keepIsValid: false, // Revalidar
        keepSubmitCount: false, // Limpiar contador de submits
      });
      
      // Mostrar toast de éxito
      show({
        severity: 'success',
        summary: 'Cambios guardados correctamente',
        detail: 'Tus cambios realizados fueron guardados correctamente.',
        life: 5000
      });
    } catch (error: unknown) {
      // Mostrar toast de error
      show({
        severity: 'error',
        summary: 'Cambios no guardados',
        detail: (error instanceof Error ? error.message : 'Lo sentimos, encontramos un error inesperado. Por favor reinicia el aplicativo e intente nuevamente.'),
        life: 8000
      });
    }
  };


  const handleSaveClick = () => {
    // Prevenir múltiples envíos
    if (isSubmitting) return;
    
    // Validación adicional
    if (!isValid) return;
    
    if (!areRequiredFieldsValid) return;
    
    // Ejecutar submit
    handleSubmit(onSubmit)();
  };

  // Helper: Obtener departmentId del perfil
  const getDepartmentIdFromProfile = useCallback((): number | null => {
    if (!profile?.departmentId) {
      return findDepartmentIdByName(profile?.department ?? "", departmentOptions);
    }

    const deptExists = departmentOptions.find(d => d.value === profile.departmentId);
    if (deptExists) {
      return profile.departmentId;
    }

    return findDepartmentIdByName(profile.department ?? "", departmentOptions);
  }, [profile, departmentOptions]);

  // Helper: Obtener municipalityId del perfil
  const getMunicipalityIdFromProfile = useCallback((): number | null => {
    if (municipalityOptions.length === 0) {
      return null;
    }

    if (profile?.municipalityId) {
      const munExists = municipalityOptions.find(m => m.value === profile.municipalityId);
      if (munExists) {
        return profile.municipalityId;
      }
    }

    return findMunicipalityIdByName(profile?.municipality ?? "", municipalityOptions);
  }, [profile, municipalityOptions]);

  // Helper: Construir valores del formulario desde el perfil
  const buildFormValuesFromProfile = useCallback((): ProfileFormData | null => {
    if (!profile || departmentOptions.length === 0) {
      return null;
    }

    const { name, lastName } = getNameAndLastName(profile);
    const docType = mapDocumentTypeToForm(profile.documentType);
    const departmentId = getDepartmentIdFromProfile();
    const municipalityId = getMunicipalityIdFromProfile();

    return {
      name,
      lastName,
      phone: profile.phoneNumber ?? "",
      department: departmentId ?? 0,
      municipality: municipalityId ?? 0,
      email: profile.email ?? "",
      documentType: docType,
      documentNumber: profile.documentNumber ?? "",
    };
  }, [profile, departmentOptions, getDepartmentIdFromProfile, getMunicipalityIdFromProfile]);

  const handleDiscardChanges = () => {
    const formValues = buildFormValuesFromProfile();
    if (!formValues) {
      return;
    }

    const departmentId = getDepartmentIdFromProfile();
    if (departmentId) {
      selectDepartment(departmentId);
    }

    reset(formValues);
  };

  // Helper: Obtener placeholder del municipio
  const getMunicipalityPlaceholder = useCallback((): string => {
    if (loadingMunicipalities) {
      return "Cargando municipios...";
    }
    if (!selectedDepartmentId) {
      return "Selecciona un departamento primero";
    }
    return "Municipio";
  }, [loadingMunicipalities, selectedDepartmentId]);

  return (
    <div className={styles.container}>
      {/* Toast global provisto por ToastProvider */}
      
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Mi información personal"
        onBack={() => router.back()}
      />

      <main className="main-container">
        <div className="subtitle">
          Gestiona tu información personal
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.formContainer}>
          <div className={styles.inputGroup}>
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <InputText
                  {...field}
                  id="name"
                  className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                  placeholder="Nombre"
                  spellCheck={false}
                />
              )}
            />
            {errors.name && (
              <span className={styles.errorMessage}>{errors.name.message}</span>
            )}
          </div>

          <div className={styles.inputGroup}>
            <Controller
              name="lastName"
              control={control}
              render={({ field }) => (
                <InputText
                  {...field}
                  id="lastName"
                  className={`${styles.input} ${errors.lastName ? styles.inputError : ''}`}
                  placeholder="Apellidos"
                  spellCheck={false}
                />
              )}
            />
            {errors.lastName && (
              <span className={styles.errorMessage}>{errors.lastName.message}</span>
            )}
          </div>

          <div className={styles.inputGroup}>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <InputText
                  {...field}
                  id="phone"
                  className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
                  placeholder="Teléfono (10 dígitos)"
                  spellCheck={false}
                  maxLength={10}
                  inputMode="numeric"
                  onKeyPress={(e) => {
                    // Solo permitir números
                    if (!/\d/.test(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => {
                    // Solo permitir números y limitar a 10 dígitos
                    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    field.onChange(value);
                  }}
                />
              )}
            />
            {errors.phone && (
              <span className={styles.errorMessage}>{errors.phone.message}</span>
            )}
          </div>

          <div className={styles.inputGroup}>
            <Controller
              name="department"
              control={control}
              render={({ field }) => (
                <Dropdown
                  {...field}
                  id="department"
                  options={departmentOptions} 
                  className={`${styles.dropdown} ${errors.department ? styles.inputError : ''}`}
                  itemTemplate={DropdownItemTemplate}
                  placeholder={loadingDepartments ? "Cargando departamentos..." : "Departamento"}
                  optionLabel="label"
                  optionValue="value"
                  panelStyle={DROPDOWN_PANEL_STYLE}
                  onChange={(e) => handleDepartmentChange(e.value)}
                  disabled={loadingDepartments}
                  loading={loadingDepartments}
                />
              )}
            />
            {errors.department && (
              <span className={styles.errorMessage}>{errors.department.message}</span>
            )}
          </div>

          <div className={styles.inputGroup}>
            <Controller
              name="municipality"
              control={control}
              render={({ field }) => (
                <Dropdown
                  {...field}
                  id="municipality"
                  options={municipalityOptions}
                  className={`${styles.dropdown} ${errors.municipality ? styles.inputError : ''}`}
                  itemTemplate={DropdownItemTemplate}
                  placeholder={getMunicipalityPlaceholder()}
                  optionLabel="label"
                  optionValue="value"
                  panelStyle={DROPDOWN_PANEL_STYLE}
                  disabled={!selectedDepartmentId || loadingMunicipalities || municipalityOptions.length === 0}
                  loading={loadingMunicipalities}
                />
              )}
            />
            {errors.municipality && (
              <span className={styles.errorMessage}>{errors.municipality.message}</span>
            )}
          </div>

          <div className={styles.inputGroupDisabled}>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <InputText
                  {...field}
                  id="email"
                  className={styles.input}
                  placeholder="Correo electrónico"
                  disabled={true}
                />
              )}
            />
          </div>

          <div className={styles.inputGroupDisabled}>
            <Controller
              name="documentType"
              control={control}
              render={({ field }) => (
                <Dropdown
                  {...field}
                  id="documentType"
                  options={documentTypes}
                  className={styles.inputDropdown}
                  placeholder="Tipo de documento"
                  disabled={true}
                  optionLabel="label"
                  optionValue="value"
                  itemTemplate={DropdownItemTemplate}
                  panelStyle={DROPDOWN_PANEL_STYLE}
                />
              )}
            />
          </div>

          <div className={styles.inputGroupDisabled}>
            <Controller
              name="documentNumber"
              control={control}
              render={({ field }) => {
                const displayValue = field.value ?? profile?.documentNumber ?? "";
                return (
                  <InputText
                    {...field}
                    id="documentNumber"
                    className={styles.input}
                    placeholder="Número de documento"
                    disabled={true}
                    value={displayValue}
                  />
                );
              }}
            />
          </div>
        </form>

        <div className="buttons">
          <Button
            onClick={handleSaveClick}
            label={isSubmitting ? "Guardando..." : "Guardar cambios"}
            className="p-button p-button-primary"
            disabled={!isValid || !hasEditableChanges || !areRequiredFieldsValid || isSubmitting || profileLoading}
          />
          <Button
            label="Descartar cambios"
            onClick={handleDiscardChanges}
            className="p-button p-button-secondary"
            disabled={isSubmitting || profileLoading}
          />
        </div>
      </main>
    </div>
  );
};

export default EditProfilePage;
