"use client";

import React, { useState, useEffect } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { Checkbox } from "primereact/checkbox";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { setPaymentMethod } from "@/store/cart/cartSlice";
import { useCreditCards } from "@/hooks";
import { getCardTypeText } from "@/helpers/credit-card.utils";
import styles from "./page.module.scss";

interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  selected: boolean;
}

const PaymentMethodsPage: React.FC = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { cards, loadCardsFromStorage } = useCreditCards();
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Cargar tarjetas desde localStorage al montar el componente
  useEffect(() => {
    loadCardsFromStorage();
  }, [loadCardsFromStorage]);

  // Crear métodos de pago dinámicamente basado en si hay tarjetas
  const getPaymentMethods = (): PaymentMethod[] => {
    const baseMethods = [
      {
        id: "pse",
        name: "PSE",
        icon: "/imgs/pse_logo.svg",
        selected: true,
      },
      /**
      {
        id: "physical",
        name: "Pago físico",
        icon: "/imgs/cash, money, currency, payment, finance.png",
        selected: false,
      },
      */
    ];

    // Solo agregar "Tarjetas debito o credito" si NO hay tarjetas agregadas
    if (cards.length === 0) {
      baseMethods.push({
        id: "cards",
        name: "Tarjetas debito o credito",
        icon: "/imgs/tarjetas.svg",
        selected: false,
      });
    }

    return baseMethods;
  };

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(getPaymentMethods());

  // Actualizar métodos de pago cuando cambien las tarjetas
  useEffect(() => {
    setPaymentMethods(getPaymentMethods());
  }, [cards.length]);

  const handleMethodChange = (methodId: string) => {
    setPaymentMethods(prev =>
      prev.map(method => ({
        ...method,
        selected: method.id === methodId
      }))
    );
    // Deseleccionar tarjeta si se selecciona un método de pago
    setSelectedCardId(null);
  };

  const handleCardChange = (cardId: string) => {
    // Deseleccionar todos los métodos de pago
    setPaymentMethods(prev =>
      prev.map(method => ({
        ...method,
        selected: false
      }))
    );
    // Seleccionar la tarjeta
    setSelectedCardId(selectedCardId === cardId ? null : cardId);
  };

  const handleConfirm = () => {
    const selectedMethod = paymentMethods.find(method => method.selected);
    const selectedCard = selectedCardId ? cards.find(card => card.id === selectedCardId) : null;
    
    if (selectedCard) {
      // Si hay una tarjeta específica seleccionada
      dispatch(setPaymentMethod({
        id: selectedCard.id,
        name: `****${selectedCard.lastFourDigits} ${getCardTypeText(selectedCard.type)}`,
        icon: "/imgs/tarjetas.svg",
      }));
    } else if (selectedMethod) {
      // Si solo se seleccionó un método de pago general
      dispatch(setPaymentMethod({
        id: selectedMethod.id,
        name: selectedMethod.name,
        icon: selectedMethod.icon,
      }));
    }
    router.back();
  };

  const getCardIcon = (brand: string) => {
    return (
      <img
        src="/imgs/tarjetas.svg"
        alt="Tarjeta"
        className={styles.cardBrandIcon}
      />
    );
  };

  return (
    <main className={styles.page}>
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={true}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Mis métodos de pago"
        onBack={() => router.back()}
        addButtonRoute="/profile/mycart/add"
        addButtonLabel="Añadir tarjeta"
      />

      <div className="main-container-flex">
        {paymentMethods.map((method) => (
          <div key={method.id} className={styles.paymentMethodItem}>
            <div className={styles.leftSection}>
              <img src={method.icon} alt={method.name} className={styles.methodIcon} />
              <span className={styles.methodName}>{method.name}</span>
            </div>
            <div className={styles.rightSection}>
              <Checkbox
                checked={method.selected}
                onChange={() => handleMethodChange(method.id)}
                className={styles.methodCheckbox}
              />
            </div>
          </div>
        ))}

        {/* Mostrar tarjetas agregadas si existen */}
        {cards.length > 0 && cards.map((card) => (
          <div key={card.id} className={styles.paymentMethodItem}>
            <div className={styles.leftSection}>
              <div className={styles.cardIcon}>
                {getCardIcon(card.brand)}
              </div>
              <div className={styles.cardDetails}>
                <div className={styles.cardNumber}>
                  ****{card.lastFourDigits} {getCardTypeText(card.type)} {card.cardholderName}
                </div>
              </div>
            </div>
            <div className={styles.rightSection}>
              <Checkbox
                checked={selectedCardId === card.id}
                onChange={() => handleCardChange(card.id)}
                className={styles.methodCheckbox}
              />
            </div>
          </div>
        ))}

        <div className="buttons">
          <button className="p-button p-button-primary" onClick={handleConfirm}>
            <span>Confirmar</span>
          </button>
        </div>
      </div>
    </main>
  );
};

export default PaymentMethodsPage;
