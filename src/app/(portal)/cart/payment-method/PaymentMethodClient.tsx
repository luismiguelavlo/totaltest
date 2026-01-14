"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { Checkbox } from "primereact/checkbox";
import styles from "./page.module.scss";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { PseCard } from "./components/PseCard";
import { SummaryGroup } from "./components/SummaryGroup";
import { FeeTotalCard } from "./components/FeeTotalCard";
import { NoticeText } from "./components/NoticeText";
import { FixedFooter } from "./components/FixedFooter";
import { useRouter, useSearchParams } from "next/navigation";
import { usePaymentNavigation } from "@/hooks";

/**
 * Client Component para la página de método de pago
 * 
 * Ya no recibe credenciales como props - las Server Actions obtienen
 * las credenciales directamente del servidor (variables de entorno).
 */
const PaymentMethodClient: React.FC = () => {
  const summary = useSelector((state: RootState) => state.cartSummary);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { handlePayment } = usePaymentNavigation();
  const isGuestMode = searchParams.get('mode') === 'guest';
  const [billingEmail, setBillingEmail] = useState<string>("");
  const [acceptTerms, setAcceptTerms] = useState<boolean>(false);

  // ✨ NO limpiar carrito al retroceder - el usuario puede querer modificar su selección
  // Solo retroceder sin limpiar, especialmente en modo invitado
  const handleBack = () => {
    // NO llamar clearSummary() - permite al usuario volver al carrito con sus items
    router.back();
  };

  return (
    <div className={styles.page}>
      <Navbar
        showTitle={true}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Método de pago"
        onBack={handleBack}
      />

      <div className="main-container-flex">
        <PseCard />

        {/* Input de email de facturación para modo invitado */}
        {isGuestMode && (
          <div className={styles.emailInputContainer}>
            <input
              type="email"
              className="p-inputtext"
              placeholder="Correo de facturación"
              value={billingEmail}
              onChange={(e) => setBillingEmail(e.target.value)}
              aria-label="Correo de facturación"
            />
          </div>
        )}

        {/* Card resumen Vehicular */}
        {summary.items.some(it => it.category === "vehicle") && (
          <>
            <SummaryGroup
              title="Trámites Vehiculares"
              items={summary.items
                .filter(it => it.category === "vehicle")
                .map(item => ({
                  id: item.id,
                  name: item.name,
                  price: item.price,
                  plate: item.plate, // ✨ Incluir placa para mostrar en "Tran. Municipal"
                }))}
              extras={[]}
            />
            {/* Mostrar aviso solo si hay items de "Tran. Municipal" */}
            {summary.items.some(
              it => it.category === "vehicle" && it.name === "Tran. Municipal"
            ) && <NoticeText />}
          </>
        )}

        {/* Card resumen Documento */}
        {summary.items.some(it => it.category === "document") && (
          <>
            <SummaryGroup
              title="Trámites Imp. de Registro"
              items={summary.items.filter(it => it.category === "document")}
              extras={[
                { label: "Estampillas", amount: 0 },
                { label: "Sistematización", amount: 0 },
                { label: "Ordenanza", amount: 0 },
              ]}
            />
            <FeeTotalCard fee={500} total={summary.total} />
            <NoticeText />
          </>
        )}

        {/* Checkbox de términos y condiciones - Solo en modo invitado */}
        {isGuestMode && (
          <div className={styles.checkboxContainer}>
            <Checkbox
              className={styles.checkbox}
              inputId="acceptTerms"
              name="acceptTerms"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.checked ?? false)}
            />
            <label htmlFor="acceptTerms" className={styles.checkboxText}>
              Acepto la{" "}
              <a
                href="/pdf/pti_syc_3.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkText}
                onClick={(e) => e.stopPropagation()}
              >
                PTI
              </a>
              {" y la "}
              <a
                href="/pdf/autorizacion_tratamiento_datos_web.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkText}
                onClick={(e) => e.stopPropagation()}
              >
                ATP
              </a>
            </label>
          </div>
        )}
      </div>
      <FixedFooter 
        onPay={handlePayment} 
        billingEmail={billingEmail}
        acceptTerms={acceptTerms}
      />
    </div>
  
  );
};

export default PaymentMethodClient;

