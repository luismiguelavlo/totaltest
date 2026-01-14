"use client";

import React from "react";
import Image from "next/image";
import { PaymentItem } from "../payment-item/PaymentItem";
import styles from "./DocumentCard.module.scss";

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
  status: 'pending' | 'warning' | 'selected' | 'expired';
  daysRemaining?: number;
  isSelected: boolean;
  validities?: string[];
}

interface DocumentCardProps {
  document: Document;
  payments: Payment[];
  onPaymentSelect: (paymentId: string) => void;
  onClose?: () => void;
}

const DocumentCard: React.FC<DocumentCardProps> = React.memo(({ 
  document, 
  payments, 
  onPaymentSelect,
  onClose 
}) => {
  return (
    <div className={styles.documentCard}>
      {/* Header del documento */}
      <div className={styles.documentHeader}>
        <div className={styles.documentIcon}>
          <Image 
            src="/imgs/document.svg" 
            alt="Documento" 
            width={24}
            height={24}
            className={styles.icon}
            loading="lazy"
          />
        </div>
        <span className={styles.documentNumber}>{document.number}</span>
        {onClose && (
          <div className={styles.closeChip}>
            <button className={styles.closeButton} onClick={onClose} aria-label="Quitar del carrito">✕</button>
          </div>
        )}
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
          <PaymentItem
            key={payment.id}
            payment={payment}
            onSelect={onPaymentSelect}
            isSelected={payment.isSelected}
          />
        ))}
      </div>
    </div>
  );
});

DocumentCard.displayName = "DocumentCard";

export { DocumentCard };