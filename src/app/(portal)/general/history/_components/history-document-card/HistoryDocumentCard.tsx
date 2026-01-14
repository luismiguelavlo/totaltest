"use client";

import React from "react";
import { HistoryPaymentItem } from "../history-payment-item/HistoryPaymentItem";
import styles from "./HistoryDocumentCard.module.scss";

interface Document {
  id: string;
  number: string;
  entity: string;
  filingDate: string;
  department: string;
  grantor: string;
  beneficiary: string;
}

interface Payment {
  id: string;
  name: string;
  validity?: string;
  price: number;
  status: 'pending' | 'warning' | 'selected';
  daysRemaining?: number;
  validities?: string[];
  entityType?: 'vehicle' | 'property';
  entityId?: string;
}

interface HistoryDocumentCardProps {
  document: Document;
  payments: Payment[];
  onClick?: () => void;
}

const HistoryDocumentCard: React.FC<HistoryDocumentCardProps> = ({ 
  document, 
  payments,
  onClick
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  const cardContent = (
    <>
      {/* Header del documento */}
      <div className={styles.documentHeader}>
        <div className={styles.documentIcon}>
          <img src="/imgs/63c6577b873621707c3c1ba2a7afcffbcf02f9f3.png" alt="document" className={styles.icon} />
        </div>
        <span className={styles.documentNumber}>{document.number}</span>
      </div>
      
      {/* Detalles del documento */}
      <div className={styles.documentDetails}>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Entidad generadora:</span>
          <span className={styles.detailValue}>{document.entity}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Fecha del radicado:</span>
          <span className={styles.detailValue}>{document.filingDate}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Departamento:</span>
          <span className={styles.detailValue}>{document.department}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Otorgante:</span>
          <span className={styles.detailValue}>{document.grantor}</span>
        </div>
        
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>A favor:</span>
          <span className={styles.detailValue}>{document.beneficiary}</span>
        </div>
      </div>
      
      {/* Lista de pagos */}
      <div className={styles.paymentsList}>
        {payments.map((payment) => (
          <HistoryPaymentItem
            key={payment.id}
            payment={payment}
            entityType={payment.entityType ?? 'property'}
            entityId={payment.entityId ?? document.number}
          />
        ))}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={styles.documentCard}
        aria-label={`Ver detalles del documento ${document.number}`}
        onClick={onClick}
        onKeyDown={handleKeyDown}
      >
        {cardContent}
      </button>
    );
  }

  return (
    <div className={styles.documentCard}>
      {cardContent}
    </div>
  );
};

export { HistoryDocumentCard };
