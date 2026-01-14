"use client";

import React from "react";
import { Checkbox } from "primereact/checkbox";
import Indicator from "@/app/(portal)/_components/card-validities/indicator/Indicator";
import { PaymentInfo } from "../payment-info/PaymentInfo";
import styles from "./PaymentItem.module.scss";

interface Payment {
  id: string;
  name: string;
  validity?: string; 
  price: number;
  status: 'pending' | 'warning' | 'selected' | 'expired';
  daysRemaining?: number;
  isSelected: boolean;
  validities?: string[]; // Para "Tran. Municipal"
  showCheckbox?: boolean; // Flag para mostrar/ocultar checkbox
}

interface PaymentItemProps {
  payment: Payment;
  onSelect: (paymentId: string) => void;
  isSelected: boolean;
}

const PaymentItem: React.FC<PaymentItemProps> = React.memo(({ 
  payment, 
  onSelect, 
  isSelected 
}) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const handleRadioChange = () => {
    onSelect(payment.id);
  };

  // ✨ Detectar si hay deudas pendientes (Tran. Municipal con vigencias)
  const isTranMunicipal = payment.name === 'Tran. Municipal';
  
  // ✨ REGLA PRINCIPAL: Si precio > 0, hay deudas pendientes
  // Hay deudas pendientes si:
  // 1. Es "Tran. Municipal" Y
  // 2. Precio > 0
  const hasPendingDebts = isTranMunicipal && payment.price > 0;
  
  // ✨ Es "Paz y Salvo" si:
  // 1. Es "Tran. Municipal" Y
  // 2. Precio === 0
  const isPazYSalvo = isTranMunicipal && payment.price === 0;

  const indicatorColor = (() => {
    // ✨ Cuando hay deudas pendientes, mostrar en rojo
    if (hasPendingDebts) {
      return '#F67277';
    }
    // ✨ Cuando es "Paz y Salvo", mostrar en verde
    if (isPazYSalvo) {
      return '#04C759';
    }
    // Sin días (caso "Pend.") → color cyan
    if (payment.daysRemaining === undefined || payment.daysRemaining === null) {
      return '#1BECF5';
    }
    if (payment.status === 'expired') {
      return '#F67277';
    }
    if (payment.status === 'warning') {
      return '#F6A072';
    }
    // Por defecto, vigente en verde
    return '#04C759';
  })();

  // ✨ Determinar el texto y valor del indicador
  const getIndicatorProps = () => {
    if (hasPendingDebts) {
      // ✨ Cuando hay deudas pendientes, mostrar "Pend." en rojo
      return {
        value: 0,
        valueTemplate: 'Pend.',
        valueColor: '#F67277',
        rangeColor: 'rgba(2, 15, 29, 0.75)'
      };
    }
    if (isPazYSalvo) {
      // ✨ Cuando es "Paz y Salvo", mostrar "Al día" en verde completo
      return {
        value: 365,
        valueTemplate: 'Al día',
        valueColor: '#04C759',
        rangeColor: '#04C759'
      };
    }
    // Caso normal
    return {
      value: payment.daysRemaining ?? 0,
      valueTemplate: payment.daysRemaining ? `${payment.daysRemaining} d` : 'Pend.',
      valueColor: indicatorColor,
      rangeColor: 'rgba(2, 15, 29, 0.75)'
    };
  };


  // Función helper para renderizar el contenido del rightSection
  const renderRightSection = () => {
    if (!payment.showCheckbox) {
      // Para otros tipos, solo mostrar precio si es > 0
      if (payment.price > 0) {
        return <span className={styles.price}>{formatPrice(payment.price)}</span>;
      }
      return null;
    }

    // Para showCheckbox = true
    if (payment.price > 0) {
      return (
        <>
          <span className={styles.price}>{formatPrice(payment.price)}</span>
          <Checkbox
            inputId={payment.id}
            name="payment"
            value={payment.id}
            checked={isSelected}
            onChange={handleRadioChange}
          />
        </>
      );
    }

    // ✨ Sin deudas: mostrar solo ícono de check para indicar paz y salvo
    return (
      <div
        className={styles.checkWrapper}
        aria-label="Vigencia paz y salvo"
      >
        <i className={`pi pi-check-circle ${styles.checkIcon}`} aria-hidden="true" />
      </div>
    );
  };

  /**
   * Formatea las vigencias para mostrar en una sola línea horizontal
   * Se muestran todos los años - el scroll horizontal permite ver los demás
   */
  const formatValiditiesText = (validities: string[]): string => {
    // Extraer solo los años de cada string "Vig. XXXX"
    const years = validities.map(v => v.replace(/^Vig\.\s*/, '').trim());
    return `Vig. ${years.join(', ')}`;
  };

  // Función helper para renderizar el contenido del middleSection
  const renderMiddleSection = () => {
    // ✨ Tran. Municipal sin deudas (Paz y Salvo): mostrar mensaje de paz y salvo
    if (isPazYSalvo) {
      return (
        <div className={styles.validities}>
          <h4 className={styles.serviceName}>{payment.name}</h4>
          <p className={styles.pazSalvoText}>Vig. Paz y Salvo</p>
        </div>
      );
    }
    
    // ✨ Tran. Municipal con deudas: mostrar vigencias a pagar en una sola línea
    if (hasPendingDebts) {
      if (payment.validities && payment.validities.length > 0) {
        const validitiesText = formatValiditiesText(payment.validities);
        return (
          <div className={styles.validities}>
            <h4 className={styles.serviceName}>{payment.name}</h4>
            <p className={styles.validityText}>{validitiesText}</p>
          </div>
        );
      } else {
        // ✨ Hay deudas pero no se pudieron extraer vigencias
        return (
          <div className={styles.validities}>
            <h4 className={styles.serviceName}>{payment.name}</h4>
            <p className={styles.validityText}>Vig. Pendiente</p>
          </div>
        );
      }
    }
    
    // Mostrar PaymentInfo para Imp. Departamental
    return (
      <PaymentInfo 
        name={payment.name}
        validity={payment.validity}
      />
    );
  };

  return (
    <div className={styles.paymentItem}>
      {/* Knob a la izquierda - reutilizando Indicator */}
      
      <div className={styles.leftSection}>
        <Indicator {...getIndicatorProps()} />
      </div>
      
      {/* Información del pago en el medio */}
      <div className={styles.middleSection}>
        {renderMiddleSection()}
      </div>
      
      {/* Precio y Checkbox a la derecha */}
      <div className={styles.rightSection}>
        {renderRightSection()}
      </div>
    </div>
  );
});

PaymentItem.displayName = "PaymentItem";

export { PaymentItem };