"use client";

import React from "react";
import { CreditCard } from "@/types/credit-card.types";
import { getCardTypeText } from "@/helpers/credit-card.utils";
import styles from "./CardItem.module.scss";

interface CardItemProps {
  card: CreditCard;
  onCardClick: (cardId: string) => void;
}

/**
 * Componente para mostrar un elemento individual de tarjeta en la lista
 * Maneja la visualización y el click de cada tarjeta
 */
const CardItem: React.FC<CardItemProps> = ({ card, onCardClick }) => {
  const getCardIcon = (brand: string) => {
    switch (brand) {
      case "visa":
        return (
          <img
            src="/imgs/cash, money, currency, payment, finance 1.svg"
            alt="Visa"
            className={styles.cardBrandIcon}
          />
        );
      case "mastercard":
        return (
          <img
            src="/imgs/mastercard.svg"
            alt="Mastercard"
            className={styles.cardBrandIcon}
          />
        );
      default:
        return <div className={styles.defaultIcon}>💳</div>;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onCardClick(card.id);
    }
  };

  return (
    <button
      type="button"
      className={styles.cardItem}
      onClick={() => onCardClick(card.id)}
      onKeyDown={handleKeyDown}
      aria-label={`Seleccionar tarjeta ${getCardTypeText(card.type)} terminada en ${card.lastFourDigits}`}
    >
      <div className={styles.cardIcon}>
        {getCardIcon(card.brand)}
      </div>
      <div className={styles.cardDetails}>
        <div className={styles.cardNumber}>
          {getCardTypeText(card.type)} *{card.lastFourDigits}
        </div>
        <div className={styles.cardholderName}>
          {card.cardholderName}
        </div>
      </div>
      <div className={styles.cardArrow}>
        <svg xmlns="http://www.w3.org/2000/svg" width="6" height="10" viewBox="0 0 6 10" fill="none">
          <path fillRule="evenodd" clipRule="evenodd" d="M0.403132 0.258601C0.654184 0.00754966 1.06122 0.00754966 1.31227 0.258601L5.59798 4.54432C5.84903 4.79537 5.84903 5.2024 5.59798 5.45345L1.31227 9.73917C1.06122 9.99022 0.654184 9.99022 0.403132 9.73917C0.152081 9.48812 0.152081 9.08108 0.403132 8.83003L4.23428 4.99888L0.403132 1.16774C0.152081 0.916687 0.152081 0.509652 0.403132 0.258601Z" fill="#1BECF5"/>
        </svg>
      </div>
    </button>
  );
};

export default CardItem;
