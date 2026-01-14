"use client";

import React from "react";
import { Controller, FieldErrors, Control } from "react-hook-form";
import { InputText } from "primereact/inputtext";
import { CreditCardFormData } from "@/types/credit-card.types";
import styles from "./CreditCardForm.module.scss";

interface CreditCardFormProps {
  control: Control<CreditCardFormData>;
  errors: FieldErrors<CreditCardFormData>;
  isValid: boolean;
  onSubmit: (data: CreditCardFormData) => void;
  formatCardNumber: (value: string) => string;
  formatExpiryDate: (value: string) => string;
  handleSubmit: (onSubmit: (data: CreditCardFormData) => void) => (e?: React.BaseSyntheticEvent) => Promise<void>;
  buttonText?: string;
  isDisabled?: boolean;
  isButtonDisabled?: boolean;
  showInfoMessage?: boolean;
  infoMessage?: string;
}

/**
 * Componente para el formulario de entrada de datos de tarjeta de crédito
 * Maneja la validación y formateo de todos los campos
 */
const CreditCardForm: React.FC<CreditCardFormProps> = ({
  control,
  errors,
  isValid,
  onSubmit,
  formatCardNumber,
  formatExpiryDate,
  handleSubmit,
  buttonText = "Guardar tarjeta",
  isDisabled = false,
  isButtonDisabled = false,
  showInfoMessage = true,
  infoMessage = "Una pequeña cantidad será debitada para validar tu tarjeta. Inmediatamente será reembolsada."
}) => {
  return (
    <>
      {/* Formulario */}
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formContainer}>
        <div className={styles.formFields}>
          {/* Número de tarjeta */}
          <div className={styles.inputGroup}>
            <Controller
              name="cardNumber"
              control={control}
              render={({ field }) => (
                <InputText
                  {...field}
                  placeholder="Número de tarjeta"
                  className={`${styles.primeInput} ${errors.cardNumber ? 'p-invalid' : ''}`}
                  onChange={(e) => {
                    const formatted = formatCardNumber(e.target.value);
                    field.onChange(formatted);
                  }}
                  maxLength={19}
                  autoComplete="cc-number"
                  disabled={isDisabled}
                />
              )}
            />
            {errors.cardNumber && (
              <span className={styles.errorMessage}>{errors.cardNumber.message}</span>
            )}
          </div>

          {/* Nombre y Apellidos */}
          <div className={styles.rowInputs}>
            <div className={styles.inputGroup}>
              <Controller
                name="firstName"
                control={control}
                render={({ field }) => (
                  <InputText
                    {...field}
                    placeholder="Nombres"
                    className={`${styles.primeInput} ${errors.firstName ? 'p-invalid' : ''}`}
                    autoComplete="cc-given-name"
                    onChange={(e) => {
                      // ✅ CONVERTIR A MAYÚSCULAS AUTOMÁTICAMENTE
                      const upperCaseValue = e.target.value.toUpperCase();
                      field.onChange(upperCaseValue);
                    }}
                    disabled={isDisabled}
                  />
                )}
              />
              {errors.firstName && (
                <span className={styles.errorMessage}>{errors.firstName.message}</span>
              )}
            </div>

            <div className={styles.inputGroup}>
              <Controller
                name="lastName"
                control={control}
                render={({ field }) => (
                  <InputText
                    {...field}
                    placeholder="Apellidos"
                    className={`${styles.primeInput} ${errors.lastName ? 'p-invalid' : ''}`}
                    autoComplete="cc-family-name"
                    onChange={(e) => {
                      // ✅ CONVERTIR A MAYÚSCULAS AUTOMÁTICAMENTE
                      const upperCaseValue = e.target.value.toUpperCase();
                      field.onChange(upperCaseValue);
                    }}
                    disabled={isDisabled}
                  />
                )}
              />
              {errors.lastName && (
                <span className={styles.errorMessage}>{errors.lastName.message}</span>
              )}
            </div>
          </div>

          {/* Fecha de expiración y CVV */}
          <div className={styles.rowInputs}>
            <div className={styles.inputGroup}>
              <Controller
                name="expiryDate"
                control={control}
                render={({ field }) => (
                  <InputText
                    {...field}
                    placeholder="Fecha de expiración"
                    className={`${styles.primeInput} ${errors.expiryDate ? 'p-invalid' : ''}`}
                    maxLength={5}
                    autoComplete="cc-exp"
                    onChange={(e) => {
                      const currentValue = e.target.value;
                      const previousValue = field.value;
                      
                      // Si se está borrando (valor actual es más corto que el anterior)
                      if (currentValue.length < previousValue.length) {
                        // Permitir borrado completo
                        field.onChange(currentValue);
                      } else {
                        // Aplicar formateo solo cuando se está escribiendo
                        const formatted = formatExpiryDate(currentValue);
                        field.onChange(formatted);
                      }
                    }}
                    disabled={isDisabled}
                  />
                )}
              />
              {errors.expiryDate && (
                <span className={styles.errorMessage}>{errors.expiryDate.message}</span>
              )}
            </div>

            <div className={styles.inputGroup}>
              <Controller
                name="cvv"
                control={control}
                render={({ field }) => (
                  <InputText
                    {...field}
                    placeholder="Código CVV"
                    className={`${styles.primeInput} ${errors.cvv ? 'p-invalid' : ''}`}
                    autoComplete="cc-csc"
                    maxLength={3}
                    onChange={(e) => {
                      // ✅ FILTRAR SOLO NÚMEROS EN TIEMPO REAL
                      const filtered = e.target.value.replace(/\D/g, "");
                      field.onChange(filtered);
                    }}
                    disabled={isDisabled}
                  />
                )}
              />
              {errors.cvv && (
                <span className={styles.errorMessage}>{errors.cvv.message}</span>
              )}
            </div>
          </div>
          {/* Mensaje informativo */}
        {showInfoMessage && (
          <div className={styles.infoMessage}>
            {infoMessage}
          </div>
        )}
        </div>

        
      </form>

      {/* Contenedor de botones */}
      <div className="buttons">
        <button
          type="submit"
          className="p-button p-button-secondary"
          disabled={isButtonDisabled || (!isDisabled && !isValid)}
          onClick={handleSubmit(onSubmit)}
        >
          <span>{buttonText}</span>
        </button>
      </div>
    </>
  );
};

export default CreditCardForm;
