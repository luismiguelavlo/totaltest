"use client";
import React, { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import styles from "./EmailConfirmation.module.scss";
import { InputText } from "primereact/inputtext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { emailOnlySchema } from "../../schemas/email-only.schema";
import { useValidation } from "../../validation-context/ValidationContext";
import formStyles from "../../shared/Form.module.scss";

// Tipo inferido del esquema
type EmailFormData = z.infer<typeof emailOnlySchema>;

export const EmailConfirmation = () => {
  const { setStepValid } = useValidation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // React Hook Form con validación Zod
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setValue,
    watch,
  } = useForm<EmailFormData>({
    resolver: zodResolver(emailOnlySchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    setStepValid("emailConfirmation", isValid);
  }, [isValid, setStepValid]);

  // Handler para cambios en el input
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValue("email", value, { shouldValidate: true });
  };

  // Sincroniza email válido al parámetro de la URL (?email=)
  const emailValue = watch("email");
  useEffect(() => {
    if (!emailValue || !isValid) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("email", emailValue);
    router.replace(`${pathname}?${params.toString()}`);
  }, [emailValue, isValid, router, pathname, searchParams]);

  // Handler para submit (aunque no se use directamente aquí)
  const onSubmit = (data: EmailFormData) => {
    // En producción, usar logger apropiado o callback al padre
  };

  return (
    <>
      <p className="title">
        Para restablecer tu contraseña, ingresa tu correo electrónico
      </p>
      
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
        <div className={formStyles.field}>
          <InputText
            placeholder="Correo electrónico"
            type="email"
            autoComplete="off"
            {...register("email")}
            onChange={handleEmailChange}
          />
          {errors.email && (
            <span className={formStyles.errorMessage}>
              {errors.email.message}
            </span>
          )}
        </div>
      </form>
    </>
  );
};
