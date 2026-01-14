import React, { useRef, useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./../../../verification-code/page.module.scss";
import { InputText } from "primereact/inputtext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import formStyles from "../../shared/Form.module.scss";
import { useValidation } from "../../validation-context/ValidationContext";

// Esquema de validación con Zod para el código de verificación
const verificationCodeSchema = z.object({
  code: z
    .string()
    .length(6, "El código debe tener exactamente 6 dígitos")
    .regex(/^\d{6}$/, "El código debe contener solo números"),
});

// Tipo inferido del esquema
type VerificationCodeFormData = z.infer<typeof verificationCodeSchema>;

export const EmailVerification = () => {
  const [values, setValues] = useState(["", "", "", "", "", ""]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const { setStepValid } = useValidation();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email");

  // IDs únicos estables para cada input del código
  // Usamos useMemo para garantizar que los IDs sean estables y no cambien entre renders
  const inputIds = useMemo(
    () => [
      "code-input-0",
      "code-input-1",
      "code-input-2",
      "code-input-3",
      "code-input-4",
      "code-input-5",
    ],
    []
  );

  // React Hook Form con validación Zod
  const {
    formState: { errors, isValid },
    setValue,
  } = useForm<VerificationCodeFormData>({
    resolver: zodResolver(verificationCodeSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      code: "",
    },
  });

  useEffect(() => {
    setStepValid("emailVerification", isValid);
  }, [isValid, setStepValid]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    idx: number
  ) => {
    const val = e.target.value.replace(/\D/g, "");
    let newValues = [...values];

    // Si se pega un string de 6 dígitos
    if (val.length === 6) {
      newValues = val.split("");
      setValues(newValues);
      const lastInput = inputs.current[5] as HTMLInputElement;
      if (lastInput) {
        lastInput.focus();
      }
      // Actualizar React Hook Form
      setValue("code", val, { shouldValidate: true });
      return;
    }

    // Solo un dígito por input
    newValues[idx] = val.slice(0, 1);
    setValues(newValues);

    // Actualizar React Hook Form
    const codeString = newValues.join("");
    setValue("code", codeString, { shouldValidate: true });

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
      setValues(newValues);

      // Actualizar React Hook Form
      setValue("code", sliced, { shouldValidate: true });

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
        {`Ingresa el código de verificación enviado a ${emailParam ?? "tu correo"}`}
      </p>
      <div className={`${formStyles.field} ${styles.codeContainer}`}>
        {values.map((val, idx) => (
          <InputText
            key={inputIds[idx]}
            ref={(el: HTMLInputElement | null) => {
              if (el) {
                inputs.current[idx] = el;
              }
            }}
            className="inputCode"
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
      
      {/* Mensaje de error */}
      {errors.code && (
        <span className={formStyles.errorMessagecode}>
          {errors.code.message}
        </span>
      )}
    </>
  );
};
