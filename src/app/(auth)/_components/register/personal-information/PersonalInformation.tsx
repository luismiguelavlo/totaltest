import React, { useEffect, useState, memo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setPersonalInfo } from "@/store";
import { RootState } from "@/store/store";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useValidation } from "../../validation-context/ValidationContext";
import { createPersonalInfoSchema, type PersonalInfoFormData } from "../../schemas/personal-info.schema";
import { NameFields } from "./components/NameFields";
import { PhoneField } from "./components/PhoneField";
import { TermsCheckbox } from "./components/TermsCheckbox";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import formStyles from "../../shared/Form.module.scss";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "../../shared/dropdownStyles";
import styles from "../../../register/page.module.scss";
import { DOCUMENT_TYPE_OPTIONS, getDocumentMaxLength } from "@/helpers/validation-helpers";

// Componente para el item template del dropdown (extraído para evitar anidación)
const DropdownItemTemplate = ({ option }: { option: { label: string } }) => (
  <div style={DROPDOWN_ITEM_STYLE}>{option.label}</div>
);

// Función helper para el item template (extraída para evitar función inline en render)
const getDropdownItemTemplate = (option: { label: string }) => (
  <DropdownItemTemplate option={option} />
);

// Componente placeholder para el dropdown (extraído para evitar anidación)
const DropdownPlaceholder = () => (
  <div
    className={`${styles.inputDropdown} p-inputtext p-component`}
    style={{
      display: 'flex',
      alignItems: 'center',
      padding: '0.75rem 0.75rem',
      color: '#6b7280',
      backgroundColor: 'var(--surface-ground)',
      border: '1px solid var(--surface-border)',
      borderRadius: '6px',
    }}
  >
    Tipo de documento
  </div>
);

interface PersonalInformationProps {
  serverError?: { field: string; message: string; step: number } | null;
  onErrorHandled?: () => void;
}

/**
 * Personal Information Component
 * 
 * This component handles the personal information form step in the registration process.
 * It supports both normal mode (with name fields) and social mode (without name fields).
 * 
 * 
 * The component follows Clean Architecture principles by:
 * - Using custom hooks for business logic (Presentation Layer)
 * - Separating UI concerns into smaller components
 * - Delegating validation to the Domain Layer (schemas)
 * - Maintaining single responsibility principle
 * 
 * @module Components
 * @author Senior Frontend Developer
 * @since 1.0.0
 */


const PersonalInformationComponent = ({ 
  serverError, 
  onErrorHandled 
}: PersonalInformationProps = {}) => {
  const { setStepValid } = useValidation();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  
  // 🔧 FIX: Leer datos del Redux store para inicializar el formulario
  const reg = useSelector((state: RootState) => state.registration);
  
  // Detect if coming from social provider
  const isSocialMode = searchParams.get('mode') === 'social';
  
  // Obtener email de searchParams (solo para sincronizar al store, no para el formulario)
  const emailFromParams = searchParams.get('email') ?? "";
  
  // State for dropdown initialization - ALWAYS wait for mount to ensure PrimeReact styles are loaded
  const [isDropdownReady, setIsDropdownReady] = useState(false);
  
  // 🔧 FIX: Estado para controlar si ya se inicializó el formulario desde el store
  const [isInitialized, setIsInitialized] = useState(false);

  // 🔧 FIX: Inicializar valores desde Redux store
  const getInitialValues = () => {
    const initialValues = {
      firstName: reg.firstName ?? "",
      lastName: reg.lastName ?? "",
      phoneNumber: reg.phoneNumber ?? "",
      documentType: reg.documentType ?? "",
      documentNumber: reg.documentNumber ?? "",
      acceptTerms: false, // No persistir términos
    };
    
    return initialValues;
  };

  // React Hook Form with dynamic validation based on mode
  const {
    register,
    control,
    watch,
    setError,
    reset,
    formState: { errors, isValid },
  } = useForm<PersonalInfoFormData>({
    resolver: zodResolver(createPersonalInfoSchema(isSocialMode)),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: getInitialValues(),
  });

  // Watch values
  const firstName = watch("firstName");
  const lastName = watch("lastName");
  const phoneNumber = watch("phoneNumber");
  const documentNumber = watch("documentNumber");
  const documentTypeValue = watch("documentType");

  // ✅ FIX: Mover handleKeyPress al nivel superior para evitar IIFE y uso de hooks en callbacks
  const handleDocumentKeyPress = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    const docType = (documentTypeValue as string) ?? '';
    
    if (!docType) {
      const controlKeys = ['Backspace','Delete','Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
      if (controlKeys.includes(event.key) || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      return;
    }
    
    const allowed: Record<string, RegExp> = {
      'Registro civil (RC)': /\d/,
      'Tarjeta de identidad (TI)': /\d/,
      'Cédula de ciudadanía (CC)': /\d/,
      'Tarjeta de extranjería (TE)': /[A-Za-z\d]/,
      'Pasaporte (PP)': /[A-Za-z\d]/,
      'Permiso especial de permanencia (PEP)': /[A-Za-z\d]/,
      'Documento de identificación extranjero (DIE)': /[A-Za-z\d]/,
      'Número de identificación tributaria (NIT)': /[\d-]/,
    };
    
    const pattern = allowed[docType];
    if (!pattern) return;
    if (!pattern.test(event.key)) event.preventDefault();
  }, [documentTypeValue]);

  // 🔧 FIX: Inicializar formulario desde Redux store al montar
  // ✅ OPTIMIZADO: Con pre-renderizado, el componente se monta una vez
  // La sincronización bidireccional (formulario <-> Redux) mantiene los valores actualizados
  useEffect(() => {
    if (!isInitialized) {
      const initialValues = getInitialValues();
      reset(initialValues);
      setIsInitialized(true);
    }
    // Nota: No re-sincronizamos después de la inicialización porque:
    // 1. Los cambios del usuario se sincronizan con Redux en tiempo real (useEffect línea 119)
    // 2. Si el usuario vuelve a un paso anterior, el formulario ya tiene los valores correctos
    // 3. Evitamos loops infinitos y conflictos entre sincronización bidireccional
  }, [isInitialized, reset, reg.firstName, reg.lastName, reg.phoneNumber, reg.documentType, reg.documentNumber]);

  // Update step validation
  useEffect(() => {
    setStepValid("personalInfo", isValid);
  }, [isValid, setStepValid]);

  // Sincronizar datos al store de registro (no bloqueante)
  useEffect(() => {
    dispatch(setPersonalInfo({
      email: emailFromParams,
      firstName: firstName ?? "",
      lastName: lastName ?? "",
      phoneNumber: phoneNumber ?? "",
      documentType: documentTypeValue ?? "",
      documentNumber: documentNumber ?? "",
    }));
  }, [dispatch, emailFromParams, firstName, lastName, phoneNumber, documentTypeValue, documentNumber]);

  // Initialize dropdown after component mount to ensure PrimeReact styles are loaded
  // This prevents the dropdown from being invisible during client-side navigation
  useEffect(() => {
    if (!isDropdownReady) {
      const timer = setTimeout(() => {
        setIsDropdownReady(true);
      }, 150); // Delay to ensure PrimeReact styles are fully loaded
      
      return () => clearTimeout(timer);
    }
  }, [isDropdownReady]);

  // Helper function to handle error notification
  const notifyErrorHandled = useCallback(() => {
    onErrorHandled?.();
  }, [onErrorHandled]);

  // Helper function to handle input focus/click
  const handleInputInteraction = useCallback((input: HTMLElement, fieldName: string) => {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    if (fieldName === 'documentType') {
      setTimeout(() => {
        input.click();
        setTimeout(notifyErrorHandled, 100);
      }, 100);
    } else {
      input.focus();
      setTimeout(notifyErrorHandled, 100);
    }
  }, [notifyErrorHandled]);

  // Helper function to process server error
  const processServerError = useCallback((error: { field: string; message: string }) => {
    const validFields = ['firstName', 'lastName', 'documentType', 'documentNumber', 'phoneNumber', 'acceptTerms'];
    
    if (!validFields.includes(error.field)) {
      return;
    }

    setError(error.field as any, {
      type: 'server',
      message: error.message
    });
    
    setTimeout(() => {
      const input = document.querySelector(`[name="${error.field}"]`) as HTMLElement;
      
      if (input) {
        handleInputInteraction(input, error.field);
      } else {
        setTimeout(notifyErrorHandled, 500);
      }
    }, 200);
  }, [setError, handleInputInteraction, notifyErrorHandled]);

  // Aplicar error del servidor al campo correspondiente
  useEffect(() => {
    if (serverError?.field) {
      processServerError(serverError);
    }
  }, [serverError, processServerError]);


  return (
    <div className={styles.formContainer}>
      <p className={styles.subtitle}>Ingresa tu información personal</p>
      
      {/* Only show name fields if NOT in social mode */}
      {!isSocialMode && (
        <NameFields register={register} errors={errors} />
      )}

      {/* Document fields (inline) */}
      <div className={formStyles.field}>
        <Controller
          name="documentType"
          control={control}
          render={({ field }) => (
            isDropdownReady ? (
              <Dropdown
                name="documentType"
                className={styles.inputDropdown}
                placeholder="Tipo de documento"
                autoComplete="off"
                options={DOCUMENT_TYPE_OPTIONS}
                optionLabel="label"
                optionValue="value"
                value={field.value}
                onChange={(e) => field.onChange(e.value)}
                itemTemplate={getDropdownItemTemplate}
                panelStyle={DROPDOWN_PANEL_STYLE}
                appendTo={globalThis.window?.document?.body}
                scrollHeight="200px"
              />
            ) : (
              <DropdownPlaceholder />
            )
          )}
        />
        {errors.documentType && (
          <span className={formStyles.errorMessage}>{errors.documentType.message}</span>
        )}
      </div>

      {/* Número de documento (bloqueado si no hay tipo) */}
      <div className={formStyles.field}>
        <Controller
          name="documentNumber"
          control={control}
          render={({ field }) => {
            const docType = (documentTypeValue as string) ?? '';
            
            return (
              <InputText
                {...field}
                name="documentNumber"
                placeholder={docType ? 'Número de documento' : 'Seleccione tipo de documento'}
                autoComplete="off"
                maxLength={getDocumentMaxLength(docType)}
                onKeyPress={handleDocumentKeyPress}
                inputMode={
                  docType === 'Cédula de ciudadanía (CC)' ||
                  docType === 'Tarjeta de identidad (TI)' ||
                  docType === 'Registro civil (RC)'
                    ? 'numeric'
                    : 'text'
                }
                disabled={!docType}
                aria-disabled={!docType}
                className={errors.documentNumber ? 'p-invalid' : ''}
              />
            );
          }}
        />
        {errors.documentNumber && (
          <span className={formStyles.errorMessage}>{errors.documentNumber.message}</span>
        )}
      </div>

      {/* Phone number field */}
      <PhoneField register={register} errors={errors} />

      {/* Terms and conditions checkbox */}
      <TermsCheckbox control={control} errors={errors} />
    </div>
  );
};

// ✅ OPTIMIZADO: Memoizar componente para evitar re-renders innecesarios
// Solo se re-renderiza cuando cambian las props (serverError, onErrorHandled)
// o cuando cambian los datos del Redux store que usa (useSelector)
const arePropsEqual = (
  prevProps: PersonalInformationProps,
  nextProps: PersonalInformationProps
): boolean => {
  // Comparar serverError
  if (prevProps.serverError !== nextProps.serverError) {
    // Si ambos son null/undefined, son iguales
    if (!prevProps.serverError && !nextProps.serverError) {
      return true;
    }
    // Si uno es null y el otro no, son diferentes
    if (!prevProps.serverError || !nextProps.serverError) {
      return false;
    }
    // Comparar propiedades del error
    if (
      prevProps.serverError.field !== nextProps.serverError.field ||
      prevProps.serverError.message !== nextProps.serverError.message ||
      prevProps.serverError.step !== nextProps.serverError.step
    ) {
      return false;
    }
  }
  
  // Comparar onErrorHandled (comparar referencias de función)
  if (prevProps.onErrorHandled !== nextProps.onErrorHandled) {
    return false;
  }
  
  return true;
};

// Exportar componente memoizado con nombre para mantener compatibilidad
export const PersonalInformation = memo(PersonalInformationComponent, arePropsEqual);
