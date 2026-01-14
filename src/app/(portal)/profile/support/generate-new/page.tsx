"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import styles from "./page.module.scss";

const entitySections = [
  {
    title: "Entidades Recomendadas",
    entities: [
      { key: "gob-santander", label: "Gob. Santander" },
      { key: "alc-bucaramanga", label: "Alc. B/manga" },
      { key: "transito-bucaramanga", label: "Transito B/manga" },
    ],
  },
  {
    title: "Gobernaciones",
    entities: [
      { key: "arauca", label: "Arauca" },
      { key: "la-guajira", label: "La Guajira" },
      { key: "santander", label: "Santander" },
    ],
  },
  {
    title: "Alcaldías",
    entities: [
      { key: "bucaramanga", label: "Bucaramanga" },
      { key: "florencia", label: "Florencia" },
      { key: "cucuta", label: "Cúcuta" },
    ],
  },
  {
    title: "Tránsitos",
    entities: [
      { key: "floridablanca", label: "Floridablanca" },
      { key: "barrancabermeja", label: "Barrancabermeja" },
      { key: "bucaramanga-transito", label: "Bucaramanga" },
    ],
  },
  {
    title: "Otros",
    entities: [
      { key: "otros-tramites", label: "Otros trámites" },
    ],
  },
];

const NewPQRPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleEntityClick = (entityKey: string) => {
    // Mantener el parámetro mode=guest si está presente
    const isGuestMode = searchParams.get('mode') === 'guest';
    const guestParam = isGuestMode ? '?mode=guest' : '';
    
    router.push(`/profile/support/generate-new/categories${guestParam}`);
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    entityKey: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleEntityClick(entityKey);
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
          {entitySections.map((section, sectionIndex) => (
            <div key={section.title} className={styles.section}>
              <h2 className={styles.sectionTitle}>{section.title}:</h2>
              
              <div className={styles.entitiesContainer}>
                {section.entities.map((entity) => (
                  <button
                    key={entity.key}
                    className={styles.entityButton}
                    onClick={() => handleEntityClick(entity.key)}
                    onKeyDown={(e) => handleKeyDown(e, entity.key)}
                    aria-label={`Seleccionar ${entity.label}`}
                  >
                    {entity.label}
                  </button>
                ))}
              </div>

              {/* Separador - no mostrar después de la última sección */}
              {sectionIndex < entitySections.length - 1 && (
                <div className={styles.separator} />
              )}
            </div>
          ))}
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default NewPQRPage;
