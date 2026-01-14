import React, { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { credentialsSchema, type CredentialsFormData } from "../../schemas/credentials.schema";
import { PasswordRequirements } from "../..";
import { useValidation } from "../../validation-context/ValidationContext";
import formStyles from "../../shared/Form.module.scss";

// esquema extraído y tipos importados

export const Credentials = () => {
  const { setStepValid } = useValidation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // React Hook Form con validación Zod
  const {
    register,
    control,
    formState: { errors, isValid },
    watch, // ✅ Agregar watch para observar cambios
  } = useForm<CredentialsFormData>({
    resolver: zodResolver(credentialsSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  // ✅ Observar cambios en los campos de contraseña
  const email = watch("email");
  const password = watch("password");
  const confirmPassword = watch("confirmPassword");

  // Actualizar el estado de validación cuando cambie
  useEffect(() => {
    setStepValid("credentials", isValid);
  }, [isValid, setStepValid]);

  // Sincronizar email válido con el parámetro de la URL (?email=)
  // Usa Zod para validar el email de forma segura (sin regex vulnerable a ReDoS)
  useEffect(() => {
    if (!email) return;
    
    // Validar usando Zod (más seguro que regex manual)
    const emailValidation = credentialsSchema.shape.email.safeParse(email);
    if (!emailValidation.success) return;
    
    const params = new URLSearchParams(searchParams.toString());
    params.set("email", email);
    router.replace(`${pathname}?${params.toString()}`);
  }, [email, router, pathname, searchParams]);

  return (
    <>
      <p className="title">Ingresa tus credenciales de acceso</p>

      <div className={formStyles.field}>
        <InputText
          placeholder="Correo electrónico"
          keyfilter="email"
          autoComplete="off"
          {...register("email")}
        />
        {/* ✅ Mantener mensaje de error solo para email */}
        {errors.email && (
          <span className={formStyles.errorMessage}>{errors.email.message}</span>
        )}
      </div>

      <Controller
        name="password"
        control={control}
        render={({ field }) => (
          <Password
            className="passwordWrapper"
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
            placeholder="Contraseña"
            toggleMask
            feedback={false} // Desactiva la sugerencia de seguridad
            inputClassName="passwordInput"
            autoComplete="off"
          />
        )}
      />
      {/* ✅ Sin mensaje de error para contraseña */}

      <Controller
        name="confirmPassword"
        control={control}
        render={({ field }) => (
          <Password
            className="passwordWrapper"
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
            placeholder="Confirmar contraseña"
            toggleMask
            feedback={false}
            inputClassName="passwordInput"
            autoComplete="off"
          />
        )}
      />
      {/* ✅ Sin mensaje de error para confirmación */}

      {/* ✅ Componente de requisitos de contraseña */}
      <PasswordRequirements
        password={password}
        confirmPassword={confirmPassword}
        showConfirmation={true}
      />
    </>
  );
};
