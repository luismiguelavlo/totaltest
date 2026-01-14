"use client";
import styles from "./page.module.scss";
import React, { useState } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { Loading } from "@/components/commons/loading/Loading";
import { Password } from "primereact/password";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "../_components/schemas/login.schema";
import { useRouter } from "next/navigation";
import formStyles from "../_components/shared/Form.module.scss";
import { useAuth } from "@/hooks";
import { useToast } from "@/contexts/ToastProvider";

// Tipo inferido del esquema
type LoginFormData = z.infer<typeof loginSchema>;

export default function Page() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();
  const toast = useToast();

  // React Hook Form con validación Zod
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: { // Agregar valores por defecto para evitar el error de input controlado
      email: "",
      password: "",
    },
  });

  // Handler para el botón de atrás
  const handleBack = () => {
    router.push('/login-options');
  };

  // Handler para submit del formulario
  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      // Simular login exitoso
      login({
        id: '1',
        email: data.email,
        name: 'Usuario Autenticado'
      });
      router.push('/general');
    } catch (error: any) {
      // Manejar error y mostrar mensaje al usuario
      const errorMessage = error?.message ?? 'Error al iniciar sesión. Por favor, intenta de nuevo.';
      toast.show({
        severity: 'error',
        summary: 'Error de autenticación',
        detail: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handler para "Olvidé mi contraseña"
  const handleForgotPassword = () => {
    router.push('/reset');
  };

  return (
    <main className={styles.main}>
      {isLoading && <Loading />}
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Correo y contraseña"
        onBack={handleBack}
      />
      <div className={`main-container `}>
        <p className={styles.title}>Ingresa tu correo y contraseña</p>
        
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          <div className={formStyles.field}>
            <InputText 
              placeholder="Correo electrónico"
              autoComplete="off" // Deshabilitar autocompletado
              {...register("email")}
            />
            {errors.email && (
              <span className={formStyles.errorMessage}>{errors.email.message}</span>
            )}
          </div>
          
          <div className={formStyles.field}>
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <Password
                  className="passwordWrapper"
                  placeholder="Contraseña"
                  toggleMask
                  feedback={false}
                  inputClassName="passwordInput"
                  autoComplete="off" // Deshabilitar autocompletado
                  value={field.value ?? ""} // Asegurar que nunca sea undefined
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur} // Agregar onBlur para mejor control
                />
              )}
            />
            {errors.password && (
              <span className={formStyles.errorMessage}>{errors.password.message}</span>
            )}
          </div>
          
          <div className="buttons">
            <Button
              type="submit"
              className={`p-button-primary ${styles.customeButton}`}
              label={isLoading ? "Ingresando..." : "Ingresar"}
              disabled={isLoading === true || isValid === false}
            />
            <Button
              type="button"
              className={`p-button-transparent ${styles.customeButton}`}
              label="Olvidé mi contraseña"
              onClick={handleForgotPassword}
            />
          </div>
        </form>
      </div>
    </main>
  );
}
