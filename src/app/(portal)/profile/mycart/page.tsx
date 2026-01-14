"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { CardItem, EmptyState } from "./_components";
import { useCreditCards } from "@/hooks";
import { logger } from "@/utils/logger";
import styles from "./page.module.scss";

const MyCartPage: React.FC = () => {
  const router = useRouter();
  const { cards, loadCardsFromStorage } = useCreditCards();

  // Cargar tarjetas desde localStorage al montar el componente (para migración)
  useEffect(() => {
    loadCardsFromStorage();
  }, [loadCardsFromStorage]);

  const handleBack = () => {
    window.history.back();
  };



  const handleCardClick = (cardId: string) => {
    router.push(`/profile/mycart/edit/${cardId}`);
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary ya maneja el logging y Sentry automáticamente
        // Este callback es para logging adicional específico de esta página
        logger.error("Error en MyCartPage", error, {
          component: "MyCartPage",
          action: "render",
          additionalData: { errorInfo, cardsCount: cards.length }
        });
      }}
    >
      <div className={styles.pageContainer}>
      {/* Navbar con botón +Añadir */}
      <Navbar
        title="Mis tarjetas"
        showButtonBack={true}
        showButtonRight={true}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        onBack={handleBack}
        addButtonRoute="/profile/mycart/add"
      />

      {/* Contenido principal */}
      <div className="main-container">
        {/* Lista de tarjetas */}
        <div className={styles.cardsList}>
          {cards.length > 0 ? (
            // Si hay tarjetas, mostrarlas
            cards.map((card) => (
              <CardItem
                key={card.id}
                card={card}
                onCardClick={handleCardClick}
              />
            ))
          ) : (
            // Si no hay tarjetas, mostrar estado vacío
            <EmptyState />
          )}
        </div>
      </div>
    </div>
    </ErrorBoundary>
  );
};

export default MyCartPage;
