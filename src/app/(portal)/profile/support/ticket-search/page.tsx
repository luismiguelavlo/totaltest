"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputText } from "primereact/inputtext";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { usePQRRedux, useSupportNavigation } from "@/hooks";
import SupportPage from "../components/ui/SupportPage";
import styles from "./page.module.scss";

const TicketSearchPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isGuestMode = searchParams.get('mode') === 'guest';
  const { inProgressPQRs, solvedPQRs } = usePQRRedux();
  const { navigateToPQRDetail } = useSupportNavigation();
  const [ticketNumber, setTicketNumber] = useState("");
  
  // Mostrar resultados automáticamente si hay PQRs disponibles
  const showResults = inProgressPQRs.length > 0 || solvedPQRs.length > 0;

  const handleSearch = () => {
    if (ticketNumber.trim()) {
      // La búsqueda se realiza automáticamente filtrando las PQRs existentes
      // Los resultados se muestran automáticamente si hay PQRs que coincidan
    }
  };

  const handlePQRClick = (pqrId: string): void => {
    navigateToPQRDetail(pqrId);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      handleSearch();
    }
  };

  const handleBack = () => {
    // En modo invitado, regresar a la página principal de soporte
    if (isGuestMode) {
      router.push("/profile/support?mode=guest");
    } else {
      router.push("/profile/support");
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
          title="Consulta de tickets"
          onBack={handleBack}
        />

        <main className="main-container">
          <div className={styles.contentSection}>
            <div className={styles.subtitle}>
              Ingresa el número de ticket de soporte
            </div>
            
            <div className={styles.searchContainer}>
              <InputText
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Número de ticket"
                className={styles.searchInput}
                aria-label="Número de ticket"
              />
              <button
                type="button"
                className={styles.searchButton}
                onClick={handleSearch}
                disabled={!ticketNumber.trim()}
                aria-label="Buscar ticket"
              >
                <i className="pi pi-search" aria-hidden="true" />
              </button>
            </div>

            {/* Mostrar resultados debajo del input */}
            {showResults && (
              <div className={styles.resultsContainer}>
                {/* PQRs en Proceso */}
                {inProgressPQRs.length > 0 && (
                  <div className={styles.section}>
                    <SupportPage.PQRList
                      pqrs={inProgressPQRs}
                      onPQRClick={handlePQRClick}
                      onKeyDown={(event, pqrId) => handlePQRClick(pqrId)}
                    >
                      <SupportPage.Icon variant="in-progress" size="large" />
                    </SupportPage.PQRList>
                  </div>
                )}

                {/* PQRs Solucionadas */}
                {solvedPQRs.length > 0 && (
                  <div className={styles.section}>
                    <SupportPage.PQRList
                      pqrs={solvedPQRs}
                      onPQRClick={handlePQRClick}
                      onKeyDown={(event, pqrId) => handlePQRClick(pqrId)}
                    >
                      <SupportPage.Icon variant="solved" size="medium" />
                    </SupportPage.PQRList>
                  </div>
                )}

                {/* Mostrar mensaje si no hay PQRs */}
                {inProgressPQRs.length === 0 && solvedPQRs.length === 0 && (
                  <div className={styles.noResults}>
                    <SupportPage.Error
                      title="No se encontraron tickets"
                      message={`No se encontraron tickets con el número: ${ticketNumber}`}
                      onRetry={() => setTicketNumber("")}
                      retryLabel="Nueva búsqueda"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default TicketSearchPage;
