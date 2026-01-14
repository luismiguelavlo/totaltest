"use client";

import React, { useMemo } from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import { useRouter } from "next/navigation";
import styles from "./page.module.scss";
import { useForm } from "react-hook-form";
import { PayActions, PayItemInput } from "@/app/(portal)/general/components/PayActions";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";

const RegistryPage: React.FC = () => {
  const router = useRouter();
  const { register, watch } = useForm<{ fiscalNumber: string }>({
    mode: "onChange",
    defaultValues: { fiscalNumber: "" },
  });
  const fiscalNumber = watch("fiscalNumber");
  const isValid = (fiscalNumber ?? "").trim().length > 0;
  const item: PayItemInput | null = useMemo(() => {
    if (!isValid) return null;
    const id = `document:registry:${fiscalNumber}`;
    return {
      id,
      name: `Boleta fiscal ${fiscalNumber}`,
      price: 125800,
      category: "document",
      entityType: "property",
      entityId: "registry",
      validityId: fiscalNumber,
      date: null,
    };
  }, [isValid, fiscalNumber]);

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        logger.error("Error en RegistryPage", error, {
          component: "RegistryPage",
          action: "error-boundary",
          errorInfo,
        });
      }}
    >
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
        title="Imp. de registro"
        onBack={() => router.back()}
      />

      <div className="main-container">
        <p className={`subtitle ${styles.subtitleGap}`}>Ingresa el número de tus boletas fiscales a pagar</p>

        <div className={styles.inputRow}>
          <InputText
            className={styles.input}
            placeholder="Número de boleta fiscal"
            aria-label="Número de boleta fiscal"
            {...register("fiscalNumber")}
          />
          <button type="button" className={styles.addChip} aria-label="Añadir boleta">
            <i className={`pi pi-plus ${styles.plusIcon}`} aria-hidden="true" />
          </button>
        </div>

        {!isValid && (
          <div className={styles.emptyState}>
            <img src="/imgs/input_registro.svg" alt="No hay resultados" className={styles.emptyIcon} />
            <p className="emptyTitle">No encontramos resultados</p>
          </div>
        )}

<div className={styles.footer}>
        <PayActions selectedItems={item ? [item] : []} addDisabled={!isValid} payDisabled={!isValid} />
      </div>
      </div>
      </div>
    </ErrorBoundary>
  );
};

export default RegistryPage;


