"use client";

import React, { useState, useMemo } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { Button } from "primereact/button";
import styles from "./PaymentSummaryDetail.module.scss";
import { useRouter } from "next/navigation";

interface EntityData {
  // Para vehículos
  plate?: string;
  location?: string;
  make?: string;
  year?: string;
  type?: string;
  engine?: string;
  image?: string;
  
  // Para propiedades/documentos
  documentNumber?: string;
  entity?: string;
  filingDate?: string;
  department?: string;
  grantor?: string;
  beneficiary?: string;
}

interface Charge {
  name: string;
  amount: number;
  isDiscount?: boolean;
}

interface PaymentData {
  paymentDate: string;
  paymentMethod: string;
  paymentMethodIcon?: string;
  charges: Charge[];
  total: number;
  validityYear?: string; // Año de vigencia
  serviceName?: string; // Nombre del trámite/servicio
}

interface PaymentSummaryDetailProps {
  entityType: 'vehicle' | 'property';
  entityData: EntityData;
  paymentData: PaymentData;
  onBack?: () => void;
  onSendEmail?: () => void;
  onDownload?: () => void;
}

const PaymentSummaryDetail: React.FC<PaymentSummaryDetailProps> = ({
  entityType,
  entityData,
  paymentData,
  onBack,
  onSendEmail,
  onDownload
}) => {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Generar keys únicas y estables para los cargos
  const chargeKeys = useMemo(
    () => paymentData.charges.map((charge, idx) => `charge-${charge.name}-${charge.amount}-${idx}`),
    [paymentData.charges]
  );

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const handleSendEmail = async () => {
    if (!onSendEmail) {
      setEmailSent(true);
      return;
    }
    try {
      setIsSending(true);
      await onSendEmail();
      setEmailSent(true);
    } finally {
      setIsSending(false);
    }
  };

  if (emailSent) {
    return (
      <div className={styles.container}>
        <Navbar
          showTitle
          showButtonBack
          showButtonRight={false}
          showShoppingCart={false}
          showMenu={false}
          showCalendar={false}
          showInfo={false}
          showRefresh={false}
          title="Resumen de pago"
          onBack={onBack}
        />

        <div className={styles.successContent}>
          <img
            src="/imgs/Completed Task, complete, task, done, finished, checklist 1.png"
            alt="Correo enviado exitosamente"
            className={styles.successIcon}
          />
          <h2 className={styles.successTitle}>¡Envió de correo exitoso!</h2>
          <p className={styles.successSubtitle}>
            ¡Tu declaración se envió con éxito! Hemos enviado un correo de confirmación a tu bandeja de entrada. Si no lo encuentras, revisa la carpeta de spam o correos no deseados.
          </p>
        </div>

        <div className={styles.actionButtons}>
          <Button
            className={styles.secondaryButton}
            onClick={() => router.push("/general")}
          >
            <span>Salir al inicio</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Navbar
        showTitle
        showButtonBack
        showButtonRight={false}
        showShoppingCart={false}
        showMenu={false}
        showCalendar={false}
        showInfo={false}
        showRefresh={false}
        title="Resumen de pago"
        onBack={onBack}
      />

      <div className={styles.content}>
        {/* Card de Entidad */}
        <div className={styles.entityCard}>
          {entityType === 'vehicle' ? (
            <>
              {/* Header con icono y placa (estilo HistoryVehicleCard) */}
              <div className={styles.vehicleHeader}>
                {entityData.image ? (
                  <img
                    src={entityData.image}
                    alt="Vehículo"
                    className={styles.vehicleImage}
                    style={{
                      maskImage: `url(${entityData.image})`,
                      WebkitMaskImage: `url(${entityData.image})`,
                    } as React.CSSProperties}
                  />
                ) : (
                  <img 
                    src="/imgs/car.png"
                    alt="vehicle"
                    className={styles.vehicleImage}
                  />
                )}
                <span className={styles.vehiclePlate}>
                  {entityData.plate ?? ""}
                </span>
              </div>

              {/* Detalles del vehículo (estilo HistoryVehicleCard) */}
              <div className={styles.vehicleDetails}>
                {entityData.location && (
                  <div className={styles.lineContainer}>
                    <div className={styles.line}>{entityData.location}</div>
                  </div>
                )}
                {(entityData.make || entityData.year) && (
                  <div className={styles.lineContainer}>
                    {entityData.make && <div className={styles.line}>{entityData.make}</div>}
                    {entityData.year && <div className={styles.line}>{entityData.year}</div>}
                  </div>
                )}
                {(entityData.type || entityData.engine) && (
                  <div className={styles.lineContainer}>
                    {entityData.type && <div className={styles.line}>{entityData.type}</div>}
                    {entityData.engine && <div className={styles.line}>{entityData.engine}</div>}
                  </div>
                )}
              </div>

              {/* Sub-sección de vigencia */}
              <div className={styles.validitySection}>
                <div className={styles.validityTitle}>{paymentData.serviceName ?? "Imp. Departamental"}</div>
                <div className={styles.validityDate}>
                  {paymentData.validityYear ? `Vig. ${paymentData.validityYear}` : "Vig. -"}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Header con icono y identificador (para propiedades) */}
              <div className={styles.entityHeader}>
                <img 
                  src="/imgs/63c6577b873621707c3c1ba2a7afcffbcf02f9f3.png" 
                  alt="document"
                  className={styles.entityIcon}
                />
                <span className={styles.entityIdentifier}>
                  {entityData.documentNumber}
                </span>
                <div className={styles.settingsIcon}>
                  <i className="pi pi-cog" />
                </div>
              </div>

              {/* Detalles de la entidad (para propiedades) */}
              <div className={styles.entityDetails}>
                <div className={styles.detailItem}>Entidad generadora: {entityData.entity}</div>
                <div className={styles.detailItem}>Fecha del radicado: {entityData.filingDate}</div>
                <div className={styles.detailItem}>Departamento: {entityData.department}</div>
                <div className={styles.detailItem}>Otorgante: {entityData.grantor}</div>
                <div className={styles.detailItem}>A favor: {entityData.beneficiary}</div>
              </div>

              {/* Sub-sección de vigencia */}
              <div className={styles.validitySection}>
                <div className={styles.validityTitle}>{paymentData.serviceName ?? "Imp. Departamental"}</div>
                <div className={styles.validityDate}>
                  {paymentData.validityYear ? `Vig. ${paymentData.validityYear}` : "Vig. -"}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Card de detalles de pago */}
        <div className={styles.paymentDetailsCard}>
          <div className={styles.paymentRow}>
            <span>Fecha de pago</span>
            <span>{paymentData.paymentDate}</span>
          </div>
          <div className={styles.paymentRow}>
            <span>Método de pago</span>
            <div className={styles.paymentMethod}>
              <img 
                src={paymentData.paymentMethodIcon ?? "/imgs/cash, money, currency, payment, finance.png"} 
                alt="payment method" 
                className={styles.paymentMethodIcon} 
              />
              <span>{paymentData.paymentMethod}</span>
            </div>
          </div>
        </div>

        {/* Card de desglose de cargos */}
        <div className={styles.chargesCard}>
          {paymentData.charges.map((charge, index) => (
            <div key={chargeKeys[index]} className={styles.chargeRow}>
              <span className={charge.isDiscount ? styles.discountText : styles.chargeName}>
                {charge.name}
              </span>
              <span className={charge.isDiscount ? styles.discountText : styles.chargeAmount}>
                {formatPrice(charge.amount)}
              </span>
            </div>
          ))}
        </div>

        {/* Card de total */}
        <div className={styles.finalChargesCard}>
          <div className={styles.totalRow}>
            <span className={styles.totalLabel}>TOTAL</span>
            <span className={styles.totalAmount}>{formatPrice(paymentData.total)}</span>
          </div>
        </div>
      </div>

      {/* Botones de acción */}
      <div className={styles.actionButtons}>
        <Button 
          className={styles.secondaryButton}
          onClick={handleSendEmail}
          disabled={isSending}
        >
          <span>Enviar declaración por correo</span>
          <i className="pi pi-envelope" />
        </Button>
        <p className={styles.infoText}>
          Recuerda revisar tu bandeja de entrada o la carpeta de spam si no ves el correo de inmediato. El tiempo para renovar la solicitud es de 15 minutos y el número máximo de intentos por documento diario es 3.
        </p>
      </div>
    </div>
  );
};

export { PaymentSummaryDetail };
