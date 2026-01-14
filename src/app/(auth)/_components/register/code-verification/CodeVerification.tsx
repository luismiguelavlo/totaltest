import React, { useState, useEffect, useRef, memo } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "next/navigation";
import styles from "./../../../register/page.module.scss";
import { InputText } from "primereact/inputtext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { verificationCodeSchema } from "../../schemas/verification-code.schema";
import formStyles from "../../shared/Form.module.scss";
import { useValidation } from "../../validation-context/ValidationContext";
import { useDispatch, useSelector } from "react-redux";
import { setCode } from "@/store";
import { RootState } from "@/store/store";

// Esquema refactorizado (string plano), mantenemos comportamiento actual
const codeVerificationSchema = verificationCodeSchema(6);

// Tipo inferido del esquema
type CodeVerificationFormData = z.infer<typeof codeVerificationSchema>;

const CodeVerificationComponent = () => {
  // 🔧 FIX: Leer código del Redux store para inicializar
  const reg = useSelector((state: RootState) => state.registration);
  
  // IDs únicos para cada input (no usar índices como keys)
  const inputIds = useRef<string[]>([
    'code-input-0',
    'code-input-1',
    'code-input-2',
    'code-input-3',
    'code-input-4',
    'code-input-5',
  ]);
  
  // 🔧 FIX: Inicializar valores desde Redux store si existe código guardado
  const getInitialCode = (): string[] => {
    if (reg.code && reg.code.length === 6) {
      return reg.code.split("");
    }
    return ["", "", "", "", "", ""];
  };
  
  const [values, setValues] = useState<string[]>(getInitialCode());
  const [isInitialized, setIsInitialized] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const { setStepValid } = useValidation();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email');
  const dispatch = useDispatch();

  // React Hook Form con validación Zod
  const {
    formState: { errors, isValid },
    setValue,
    trigger,
  } = useForm<CodeVerificationFormData>({
    resolver: zodResolver(codeVerificationSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      code: reg.code ?? "",
    },
  });

  // 🔧 FIX: Inicializar formulario desde Redux store al montar
  // ✅ OPTIMIZADO: Con pre-renderizado, el componente se monta una vez
  // La sincronización bidireccional (formulario <-> Redux) mantiene los valores actualizados
  useEffect(() => {
    if (!isInitialized) {
      const hasStoredCode = reg.code && reg.code.length === 6;
      
      if (hasStoredCode) {
        const initialCode = reg.code.split("");
        setValues(initialCode);
        setValue("code", reg.code);
        
        // Trigger validation después de inicializar
        setTimeout(() => trigger("code"), 100);
      }
      
      setIsInitialized(true);
    }
    // Nota: No re-sincronizamos después de la inicialización porque:
    // 1. Los cambios del usuario se sincronizan con Redux en tiempo real (en handleChange, handlePaste)
    // 2. Si el usuario vuelve a un paso anterior, el formulario ya tiene los valores correctos
    // 3. Evitamos loops infinitos y conflictos entre sincronización bidireccional
  }, [isInitialized, reg.code, setValue, trigger]);

  // Actualizar el estado de validación cuando cambie
  useEffect(() => {
    setStepValid("codeVerification", isValid);
  }, [isValid, setStepValid]);


  // Función para actualizar valores y validar
  const updateValuesAndValidate = (newValues: string[]) => {
    // Forzar re-renderizado inmediato del estado local
    flushSync(() => {
      setValues(newValues);
    });
    
    setValue("code", newValues.join(""));
    dispatch(setCode(newValues.join("")));
    // Trigger validation después de actualizar
    setTimeout(() => trigger("code"), 0);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    idx: number
  ) => {
    const val = e.target.value.replace(/\D/g, "");
    let newValues = [...values];

    // Si se pega un string de 6 dígitos
    if (val.length === 6) {
      newValues = val.split("");
      
      // Forzar re-renderizado inmediato para pegado de 6 dígitos
      flushSync(() => {
        setValues(newValues);
      });
      
      setValue("code", newValues.join(""));
      dispatch(setCode(newValues.join("")));
      // Trigger validation después de actualizar
      setTimeout(() => trigger("code"), 0);
      
      const lastInput = inputs.current[5] as HTMLInputElement;
      if (lastInput) {
        lastInput.focus();
      }
      return;
    }

    // Solo un dígito por input
    newValues[idx] = val.slice(0, 1);
    updateValuesAndValidate(newValues);

    // Avanza al siguiente input si se ingresó un número
    if (val && idx < 5) {
      const nextInput = inputs.current[idx + 1] as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "");
    const sliced = paste.slice(0, 6); // Tomar solo los primeros 6

    if (sliced.length > 0) {
      const newValues = [...values];
      sliced.split("").forEach((char, index) => {
        newValues[index] = char;
      });
      
      // Forzar re-renderizado inmediato para pegado
      flushSync(() => {
        setValues(newValues);
      });
      
      setValue("code", newValues.join(""));
      dispatch(setCode(newValues.join("")));
      // Trigger validation después de actualizar
      setTimeout(() => trigger("code"), 0);

      // Enfocar el siguiente input vacío o el último
      const nextIndex = Math.min(sliced.length, 5);
      const nextInput = inputs.current[nextIndex] as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }

      e.preventDefault();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => {
    if (e.key === "Backspace" && !values[idx] && idx > 0) {
      const prevInput = inputs.current[idx - 1] as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  

  return (
    <>
      <p className="title">
        {`Ingresa el código de verificación enviado a ${emailParam ?? 'tu correo'}`}
      </p>
      <div className={styles.codeContainer}>
        {values.map((val, idx) => (
          <InputText
            key={inputIds.current[idx]}
            ref={(el: HTMLInputElement | null) => {
              if (el) {
                inputs.current[idx] = el;
              }
            }}
            className={`inputCode ${val ? 'filled' : ''}`}
            value={val}
            onChange={(e) => handleChange(e, idx)}
            onPaste={handlePaste}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            maxLength={1}
            inputMode="numeric"
            autoComplete="off"
            style={{ textAlign: "center" }}
          />
        ))}
      </div>
      {errors.code && (
        <span className={formStyles.errorMessagecode}>
          {errors.code.message}
        </span>
      )}
    </>
  );
};

// ✅ OPTIMIZADO: Memoizar componente para evitar re-renders innecesarios
// Solo se re-renderiza cuando cambian los datos del Redux store que usa (useSelector)
// o cuando cambian los searchParams
export const CodeVerification = memo(CodeVerificationComponent);
