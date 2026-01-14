"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import styles from "./page.module.scss";

const pqrCategories = [
  {
    key: "impuesto-registro",
    label: "Impuesto de Registro",
  },
  {
    key: "estampillas",
    label: "Estampillas",
  },
  {
    key: "impuesto-vehicular",
    label: "Impuesto Vehicular",
  },
  {
    key: "transito-municipal",
    label: "Transito Municipal",
  },
  {
    key: "soat",
    label: "SOAT",
  },
  {
    key: "gas",
    label: "Gas",
  },
  {
    key: "energia-electrica",
    label: "energía Eléctrica",
  },
  {
    key: "internet-television",
    label: "Internet y Televisión",
  },
  {
    key: "agua-alcantarillado",
    label: "Agua y Alcantarillado",
  },
];

const PQRCategoriesPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleCategoryClick = (categoryKey: string) => {
    // Mantener el parámetro mode=guest si está presente
    const isGuestMode = searchParams.get('mode') === 'guest';
    const guestParam = isGuestMode ? '?mode=guest' : '';
    
    router.push(`/profile/support/generate-new/categories/form${guestParam}`);
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    categoryKey: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleCategoryClick(categoryKey);
    }
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary manejará el error automáticamente
      }}
    >
      <div className={styles.container}>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Nueva PQR"
          onBack={() => router.back()}
        />

        <main className="main-container">
          <div className={styles.cardsContainer}>
            {pqrCategories.map((category) => (
              <button
                key={category.key}
                type="button"
                className={styles.card}
                aria-label={category.label}
                onClick={() => handleCategoryClick(category.key)}
                onKeyDown={(e) => handleKeyDown(e, category.key)}
              >
                <div className={styles.cardText}>{category.label}</div>
                <div className={styles.spacer} />
                <div className={styles.chevronContainer}>
                  <i className={`pi pi-chevron-right ${styles.chevronIcon}`} />
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default PQRCategoriesPage;
