"use client";
import styles from "./page.module.scss";
import React from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { emailOnlySchema } from "../_components/schemas/email-only.schema";
import formStyles from "../_components/shared/Form.module.scss";

// Tipo inferido del esquema
type EmailFormData = z.infer<typeof emailOnlySchema>;

export default function LoginWithCodePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // React Hook Form con validación Zod
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<EmailFormData>({
    resolver: zodResolver(emailOnlySchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: { // Agregar valores por defecto para evitar el error de input controlado
      email: "",
    },
  });

  // Limpieza de legado: sin window.*

  // Handler para el botón de atrás
  const handleBack = () => {
    router.back();
  };

  // Handler para el formulario
  const onSubmit = (data: EmailFormData) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("email", data.email);
    router.push(`/verification-code?${params.toString()}`);
  };

  return (
    <>
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Código al correo"
        onBack={handleBack}
      />
      <main className={`main-container`}>
        <p className="title">Ingresa tu correo electrónico</p>
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          <div className={formStyles.field}>
            <InputText 
              placeholder="Correo electrónico"
              autoComplete="off"
              {...register("email")}
            />
            {errors.email && (
              <span className={formStyles.errorMessage}>{errors.email.message}</span>
            )}
          </div>
          <div className="buttons">
            <Button
              type="submit"
              className={`p-button-primary ${styles.customeButton}`}
              label="Continuar"
              disabled={!isValid}
            />
          </div>
        </form>
      </main>
    </>
  );
}