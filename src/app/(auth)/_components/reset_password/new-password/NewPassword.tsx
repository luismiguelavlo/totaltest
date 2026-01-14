import React, { useEffect } from "react";
import styles from "./../../../register/page.module.scss";
import { Password } from "primereact/password";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { newPasswordSchema, type NewPasswordFormData } from "../../schemas/new-password.schema";
import { useRouter } from "next/navigation";
import { PasswordRequirements } from "../../shared/password-requirements";
import { useValidation } from "../../validation-context/ValidationContext";

// Tipo inferido del esquema importado

export const NewPassword = () => {
  const router = useRouter();
  const { setStepValid } = useValidation();

  // React Hook Form con validación Zod
  const {
    handleSubmit,
    formState: { isValid },
    setValue,
    watch,
  } = useForm<NewPasswordFormData>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onChange", // Validación en tiempo real
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    setStepValid("newPassword", isValid);
  }, [isValid, setStepValid]);

  // Observar cambios en los campos para validación en tiempo real
  const password = watch("password");
  const confirmPassword = watch("confirmPassword");

  // Handler para cambios en la contraseña
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValue("password", value, { shouldValidate: true });
  };

  // Handler para cambios en la confirmación
  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValue("confirmPassword", value, { shouldValidate: true });
  };

  // Handler para submit (redirigir a /login)
  const onSubmit = (data: NewPasswordFormData) => {

    
    // Redirigir a /login después de establecer la contraseña
    router.push("/login");
  };

  return (
    <>
      <p className="title">Ingresa y confirma tu nueva contraseña</p>
      
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
        <Password
          className="passwordWrapper"
          value={password}
          onChange={handlePasswordChange}
          placeholder="Nueva contraseña"
          toggleMask
          feedback={false} // Desactiva la sugerencia de seguridad
          inputClassName="passwordInput"
          autoComplete="new-password"
        />

        <Password
          className="passwordWrapper"
          value={confirmPassword}
          onChange={handleConfirmPasswordChange}
          placeholder="Confirmar nueva contraseña"
          toggleMask
          feedback={false}
          inputClassName="passwordInput"
          autoComplete="new-password"
        />

        {/* Componente reutilizable de requisitos de contraseña */}
        <PasswordRequirements
          password={password}
          confirmPassword={confirmPassword}
          showConfirmation={true}
        />

        {/* Botón submit oculto para manejar la validación del formulario */}
        <button type="submit" style={{ display: 'none' }}>
          Submit
        </button>
      </form>
    </>
  );
};
