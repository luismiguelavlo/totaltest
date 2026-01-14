"use client";

import React from "react";
import type { 
  TaxesCheckoutPayload, 
  TaxesWidgetProps,
  TaxesResult,
  TaxesItem 
} from "@/types/ai-chat.types";
import styles from "./TaxesWidget.module.scss";

// Re-exportar tipos para mantener compatibilidad con código existente
export type { TaxesItem, TaxesResult, TaxesWidgetProps };

export const TaxesWidget: React.FC<TaxesWidgetProps> = ({
  logoUrl = "/imgs/logosolo.svg",
  mode,
  statusText,
  error,
  resultado,
  isCheckoutLoading = false,
  onLookup,
  onReset,
  onToggleDep,
  onToggleMunicipales,
  onCheckout,
}) => {
  const [placa, setPlaca] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Validar formato de placa (carro: ABC123 o moto: CKR72E)
  const isValidPlate = (plate: string): boolean => {
    const normalized = plate.toUpperCase().trim();
    // Formato carro: 3 letras + 3 números (ej: ABC123)
    const carPlatePattern = /^[A-Z]{3}\d{3}$/;
    // Formato moto: 3 letras + 2 números + 1 letra (ej: CKR72E)
    const motorcyclePlatePattern = /^[A-Z]{3}\d{2}[A-Z]$/;
    
    return carPlatePattern.test(normalized) || motorcyclePlatePattern.test(normalized);
  };

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    const normalized = placa.toUpperCase().trim();
    if (!isValidPlate(normalized)) return;
    
    // Deshabilitar el formulario inmediatamente
    setIsSubmitting(true);
    
    // Llamar a onLookup que cambiará el modo a "loading"
    onLookup?.(normalized);
  };

  // Resetear isSubmitting cuando el modo cambia (para permitir nueva consulta después de error)
  React.useEffect(() => {
    if (mode === "input" || mode === "error") {
      setIsSubmitting(false);
    }
  }, [mode]);

  return (
    <div className={styles.container}>
      {/* Header marca */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <img src={logoUrl} alt="TotalApp" className={styles.logo} width={36} height={27} />
          <span className={styles.headerTitle}>Consulta de impuestos vehiculares</span>
        </div>
        {statusText && mode !== "results" ? (
          <div className={styles.headerSubtitle}>{statusText}</div>
        ) : null}
      </div>

      {/* Input */}
      {mode === "input" && (
        <form onSubmit={handleSubmit} className={styles.formContainer}>
          <label htmlFor="taxes_placa" className={styles.label}>Placa del vehículo</label>
          <input
            id="taxes_placa"
            value={placa}
            onChange={(e) => setPlaca(e.target.value.toUpperCase())}
            placeholder="ABC123 o CKR72E"
            pattern="^[A-Z]{3}[0-9]{3}$|^[A-Z]{3}[0-9]{2}[A-Z]$"
            required
            autoFocus
            disabled={isSubmitting}
            aria-label="Placa del vehículo (formato carro: ABC123 o moto: CKR72E)"
            className={styles.input}
          />
          <button 
            type="submit" 
            className={styles.buttonPrimary}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <i className={`pi pi-spin pi-spinner ${styles.buttonSpinner}`} aria-hidden="true" />
                {' '}Consultando...
              </>
            ) : (
              "Consultar impuestos"
            )}
          </button>
          <div className={styles.helpText}>
            Formato: Carro (ABC123) o Moto (CKR72E)
          </div>
        </form>
      )}

      {/* Loading */}
      {mode === "loading" && (
        <div className={styles.loadingContainer}>
          <i className={`pi pi-spin pi-spinner ${styles.loadingSpinner}`} aria-hidden="true" />
          <span className={styles.loadingText}>Consultando vigencias…</span>
        </div>
      )}

      {/* Error */}
      {mode === "error" && error && (
        <div className={styles.errorContainer}>
          <div className={styles.errorMessage}>{error.message}</div>
          <button onClick={() => onReset?.()} className={styles.buttonSecondary}>Intentar de nuevo</button>
        </div>
      )}

      {/* Results */}
      {mode === "results" && resultado && (
        <div className={styles.resultsContainer}>
          <div className={styles.placaHeader}>
            <div className={styles.placaBadgeRow}>
              <span className={styles.badge}>Placa</span>
              <span className={styles.placaValue}>{resultado.placa}</span>
            </div>
            <div className={styles.helperText}>A continuación te muestro el detalle de las vigencias municipales pendientes por pagar.</div>
          </div>

          {/* Municipales */}
          <div className={styles.section}>
            <div className={styles.sectionTitleRow}>
              <div className={styles.sectionTitle}>Tránsito municipal</div>
            </div>
            {resultado.municipales.length > 0 ? (
              <div className={styles.itemList}>
                {resultado.municipales.map((item) => (
                  <div key={item.id} className={styles.itemRow}>
                    <div className={styles.itemContent}>
                      <div className={styles.itemTitle}>{item.nombre}</div>
                      <div className={styles.itemSubtitle}>{item.periodo}</div>
                    </div>
                    <div className={styles.itemAmount}>{item.montoFmt}</div>
                  </div>
                ))}
                <div className={`${styles.summaryRow} ${styles.summaryRowHighlight}`}>
                  <div className={styles.summaryLabel}>Total Tránsito municipal</div>
                  <div className={styles.summaryValue}>
                    {resultado.municipalesIncluidas !== false ? resultado.totales.municipalFmt : "$ 0"}
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.emptyState}>No encontramos vigencias municipales pendientes.</div>
            )}
          </div>

          {/* Totales y CTA - Solo mostrar si hay vigencias */}
          {(resultado.municipales.length > 0 || resultado.departamentales.length > 0) && (
            <div className={styles.totalsSection}>
              <div className={styles.totalGeneralRow}>
                <div className={styles.totalGeneralLabel}>Total a pagar</div>
                <div className={styles.totalGeneralValue}>
                  {resultado.municipalesIncluidas !== false ? resultado.totales.municipalFmt : "$ 0"}
                </div>
              </div>
              <button
                onClick={() => {
                  const payload: TaxesCheckoutPayload = {
                    placa: resultado.placa,
                    departamentalesSeleccionadas: [],
                    municipalesIncluidas: resultado.municipalesIncluidas !== false,
                    totalGeneral:
                      resultado.municipalesIncluidas !== false
                        ? resultado.totales.municipal
                        : 0,
                    totalGeneralFmt:
                      resultado.municipalesIncluidas !== false
                        ? resultado.totales.municipalFmt
                        : "$ 0",
                  };

                  onCheckout?.(payload);
                }}
                className={styles.checkoutButton}
                disabled={isCheckoutLoading}
                aria-busy={isCheckoutLoading}
              >
                {isCheckoutLoading ? "Generando pago..." : "Continuar al pago"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};


