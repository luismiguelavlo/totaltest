"use client";

import React from "react";
import { CardType } from "@/types/credit-card.types";
import styles from "./CreditCardVisual.module.scss";

interface CreditCardVisualProps {
  cardNumber: string;
  firstName: string;
  lastName: string;
  expiryDate: string;
  cvv: string;
  cardType: CardType;
  cardBrand: string;
  isFlipped: boolean;
}

/**
 * Componente para visualizar la tarjeta de crédito en tiempo real
 * Muestra los datos del formulario de manera visual
 */
const CreditCardVisual: React.FC<CreditCardVisualProps> = ({
  cardNumber,
  firstName,
  lastName,
  expiryDate,
  cvv,
  cardType,
  cardBrand,
  isFlipped,
}) => {
  return (
    <div className={styles.cardContainer}>
      <div className={`${styles.creditCard} ${isFlipped ? styles.flipped : ''}`}>
        {/* Frente de la tarjeta */}
        <div className={styles.cardFront}>
          {/* Header de la tarjeta */}
          <div className={styles.cardHeader}>
            <div className={styles.cardBrand}>
              {cardType && (
                <img
                  src={cardType === "visa" 
                    ? "/imgs/cash, money, currency, payment, finance 1.svg"
                    : "/imgs/mastercard.svg"
                  }
                  alt={cardBrand}
                  className={styles.brandIcon}
                />
              )}
              <span className={styles.brandText}>{cardBrand ?? "Credit Card"}</span>
            </div>
            <div className={styles.chipIcon}>
              <div className={styles.chipSvg}></div>
            </div>
          </div>

          {/* Número de la tarjeta */}
          <div className={styles.cardNumberSection}>
            <span className={styles.cardNumberLabel}>Número de tarjeta</span>
            <span className={styles.cardNumber}>
              {cardNumber ?? "XXXX XXXX XXXX XXXX"}
            </span>
          </div>

          {/* Footer de la tarjeta */}
          <div className={styles.cardFooter}>
            <div className={styles.cardholderName}>
              {firstName || lastName 
                ? `${firstName ?? ""} ${lastName ?? ""}`.trim().toUpperCase()
                : "NOMBRE APELLIDO"
              }
            </div>
            <div className={styles.expirySection}>
              <span className={styles.expiryLabel}>Fecha ven.</span>
              <span className={styles.expiryDate}>
                {expiryDate ?? "MM/YY"}
              </span>
            </div>
          </div>
        </div>

        {/* Reverso de la tarjeta */}
        <div className={styles.cardBack}>
          <div className={styles.cardBackContent}>
            <div className={styles.magneticStripe}></div>
            <div className={styles.signaturePanel}>
              <div className={styles.signatureLabel}>Firma del titular</div>
              <div className={styles.signatureLine}></div>
            </div>
            <div className={styles.cvvSection}>
              <span className={styles.cvvLabel}>CVV</span>
              <span className={styles.cvvNumber}>
                {cvv ?? "XXX"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreditCardVisual;
