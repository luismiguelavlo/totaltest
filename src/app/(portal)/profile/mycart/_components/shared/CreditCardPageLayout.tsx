/**
 * Credit Card Page Layout Component
 *
 * This component provides a shared layout for credit card pages including
 * the navbar and main container structure. It eliminates code duplication
 * between add and edit pages.
 *
 * @module CreditCardPageLayout
 * @author Senior Frontend Developer
 * @since 1.0.0
 */

import React from "react";
import { Navbar } from "@/components/commons/navbar/Navbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { logger } from "@/utils/logger";
import styles from "./CreditCardPageLayout.module.scss";

/**
 * Props for the CreditCardPageLayout component
 */
interface CreditCardPageLayoutProps {
  /** Page title to display in navbar */
  title: string;
  /** Callback function for back button */
  onBack: () => void;
  /** Main content to render inside the layout */
  children: React.ReactNode;
  /** Additional CSS class for the page container */
  className?: string;
}

/**
 * Shared layout component for credit card pages
 *
 * This component provides a consistent layout structure for all credit card
 * related pages including the navbar and main content area. It eliminates
 * code duplication and ensures consistent styling across pages.
 *
 * @param props - Component props
 * @returns JSX element with the page layout
 *
 * @example
 * ```typescript
 * const MyPage = () => {
 *   const { handleBack } = useCreditCards();
 *
 *   return (
 *     <CreditCardPageLayout
 *       title="Agregar tarjeta"
 *       onBack={handleBack}
 *     >
 *       <CreditCardVisual {...cardProps} />
 *       <CreditCardForm {...formProps} />
 *     </CreditCardPageLayout>
 *   );
 * };
 * ```
 */
export const CreditCardPageLayout: React.FC<CreditCardPageLayoutProps> = ({
  title,
  onBack,
  children,
  className = "",
}) => {
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary ya maneja el logging y Sentry automáticamente
        // Este callback es para logging adicional específico de este componente
        logger.error("Error en CreditCardPageLayout", error, {
          component: "CreditCardPageLayout",
          action: "render",
          additionalData: { title, errorInfo }
        });
      }}
    >
      <div className={`${styles.pageContainer} ${className}`}>
        {/* Navbar */}
        <Navbar
          title={title}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          onBack={onBack}
        />

        {/* Contenido principal */}
        <div className={styles.container}>
          {children}
        </div>
      </div>
    </ErrorBoundary>
  );
};
