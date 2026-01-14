"use client";

import React from "react";
import { CreditCardVisual, CreditCardForm } from "../_components";
import { CreditCardPageLayout } from "../_components/shared";
import { useCreditCardForm, useCreditCards } from "@/hooks";
import { formatCardNumber, formatExpiryDate } from "@/helpers/credit-card.utils";
import { CreditCardFormData } from "@/schemas/credit-card.schema";
import { CreditCard } from "@/types/credit-card.types";

const AddCardPage: React.FC = () => {
  // Hooks centralizados
  const {
    control,
    handleSubmit,
    errors,
    isValid,
    watchedCardNumber,
    watchedFirstName,
    watchedLastName,
    watchedExpiryDate,
    watchedCvv,
    cardType,
    cardBrand,
    isCardFlipped,
  } = useCreditCardForm();

  const { createCard, handleBack } = useCreditCards();

  // Manejar envío del formulario
  const onSubmit = async (data: CreditCardFormData) => {
    const cleanCardNumber = data.cardNumber.replace(/\s/g, "");
    const newCard: CreditCard = {
      id: Date.now().toString(),
      type: "credit",
      brand: cardType ?? "visa",
      lastFourDigits: cleanCardNumber.slice(-4),
      cardholderName: `${data.firstName} ${data.lastName}`,
      cardNumber: cleanCardNumber,
      expiryDate: data.expiryDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    createCard(newCard);
    // Navegar de vuelta después de crear la tarjeta
    handleBack();
  };

  return (
    <CreditCardPageLayout
      title="Agregar tarjeta"
      onBack={handleBack}
    >
      {/* Tarjeta visual */}
      <CreditCardVisual
        cardNumber={watchedCardNumber}
        firstName={watchedFirstName}
        lastName={watchedLastName}
        expiryDate={watchedExpiryDate}
        cvv={watchedCvv}
        cardType={cardType}
        cardBrand={cardBrand}
        isFlipped={isCardFlipped}
      />

      {/* Formulario */}
      <CreditCardForm
        control={control}
        errors={errors}
        isValid={isValid}
        onSubmit={onSubmit}
        formatCardNumber={formatCardNumber}
        formatExpiryDate={formatExpiryDate}
        handleSubmit={handleSubmit}
        buttonText="Guardar tarjeta"
        isDisabled={false}
        showInfoMessage={true}
        infoMessage="Una pequeña cantidad será debitada para validar tu tarjeta. Inmediatamente será reembolsada."
      />
    </CreditCardPageLayout>
  );
};

export default AddCardPage;
