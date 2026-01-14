"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { CreditCardVisual, CreditCardForm } from "../../_components";
import { CreditCardPageLayout, DeleteCardDialog } from "../../_components/shared";
import { useCreditCards } from "@/hooks";
import { CreditCardFormData } from "@/schemas/credit-card.schema";
import { CreditCard } from "@/types/credit-card.types";
import { getCardType, getCardBrandText, formatCardNumber, formatExpiryDate } from "@/helpers/credit-card.utils";



const EditCardPage: React.FC = () => {
  const params = useParams();
  const cardId = params.id as string;
  
  const [cardData, setCardData] = useState<CreditCard | null>(null);
  const [cardType, setCardType] = useState<"visa" | "mastercard" | null>(null);
  const [cardBrand, setCardBrand] = useState<string>("");
  const isCardFlipped = false; // Tarjeta siempre en posición frontal en modo edición
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // Formulario sin validación (solo para mostrar datos)
  const form = useForm<CreditCardFormData>({
    mode: "onChange",
    defaultValues: {
      cardNumber: "",
      firstName: "",
      lastName: "",
      expiryDate: "",
      cvv: "",
    },
  });

  const { control, handleSubmit, watch, reset } = form;
  
  // Valores observados
  const watchedCardNumber = watch("cardNumber");
  const watchedFirstName = watch("firstName");
  const watchedLastName = watch("lastName");
  const watchedExpiryDate = watch("expiryDate");
  const watchedCvv = watch("cvv");
  
  // Errores vacíos (no hay validación)
  const errors = {};
  const isValid = true; // Siempre válido para formulario de solo lectura

  const { getCard, deleteCard, handleBack, loadCardsFromStorage } = useCreditCards();

  // Cargar datos de la tarjeta al montar el componente
  useEffect(() => {
    // Primero cargar desde localStorage para migración
    loadCardsFromStorage();
    
    // Luego obtener la tarjeta específica
    const card = getCard(cardId);
    
    if (card) {
      setCardData(card);
      
      // Extraer nombre y apellido del cardholderName
      const nameParts = card.cardholderName.split(" ");
      const firstName = nameParts[0] ?? "";
      const lastName = nameParts.slice(1).join(" ");
      
      // Detectar tipo de tarjeta
      const detectedType = getCardType(card.cardNumber);
      const detectedBrand = detectedType ? getCardBrandText(detectedType) : "";
      setCardType(detectedType);
      setCardBrand(detectedBrand);
      
      // Formatear el número de tarjeta para mostrar con espacios
      const formattedCardNumber = formatCardNumber(card.cardNumber);
      
      // Precargar datos en el formulario
      reset({
        cardNumber: formattedCardNumber,
        firstName: firstName,
        lastName: lastName,
        expiryDate: card.expiryDate,
        cvv: "***", // CVV no se guarda por seguridad
      });
    } else {
      // Si no se encuentra la tarjeta, regresar a la lista
      handleBack();
    }
  }, [cardId, reset, getCard, handleBack, formatCardNumber, loadCardsFromStorage]);

  // Función para mostrar dialog de confirmación
  const onDelete = () => {
    setShowDeleteDialog(true);
  };

  // Función para confirmar eliminación
  const onConfirmDelete = async () => {
    setShowDeleteDialog(false);
    await deleteCard(cardId);
    // Navegar de vuelta después de eliminar la tarjeta
    handleBack();
  };

  // Función para cancelar eliminación
  const onCancelDelete = () => {
    setShowDeleteDialog(false);
  };

  if (!cardData) {
    return <div>Cargando...</div>;
  }

  return (
    <CreditCardPageLayout
      title="Mis tarjetas"
      onBack={handleBack}
    >
      {/* Tarjeta visual */}
      <CreditCardVisual
        cardNumber={watchedCardNumber}
        firstName={watchedFirstName}
        lastName={watchedLastName}
        expiryDate={watchedExpiryDate}
        cvv={watchedCvv !== "***" ? watchedCvv : "XXX"}
        cardType={cardType}
        cardBrand={cardBrand}
        isFlipped={isCardFlipped}
      />

      {/* Formulario */}
      <CreditCardForm
        control={control}
        errors={errors}
        isValid={isValid}
        onSubmit={onDelete}
        formatCardNumber={formatCardNumber}
        formatExpiryDate={formatExpiryDate}
        handleSubmit={handleSubmit}
        buttonText="Eliminar tarjeta"
        isDisabled={true}
        isButtonDisabled={false}
        showInfoMessage={true}
        infoMessage="Esta tarjeta será eliminada permanentemente de tu cuenta."
      />

      {/* Dialog de confirmación */}
      <DeleteCardDialog
        visible={showDeleteDialog}
        onAccept={onConfirmDelete}
        onReject={onCancelDelete}
        cardBrand={cardBrand}
        lastFourDigits={cardData?.cardNumber?.slice(-4) ?? "****"}
      />
    </CreditCardPageLayout>
  );
};

export default EditCardPage;
