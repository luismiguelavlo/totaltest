import React, { useCallback } from "react";
import styles from "./Validity.module.scss";
import Indicator from "../indicator/Indicator";
import ValidityDate from "../validity-date/ValidityDate";
import { Checkbox } from "primereact/checkbox";
import { computeDays } from "@/utils/validities";

interface ValidityProps {
  title: string;
  date: string;
  status?: 'active' | 'expired' | 'no-date' | 'pending' | 'warning';
  type?: 'vehicle' | 'property';
  rightIcon?: 'exclamation' | 'check' | null;
  amount?: number | null;
  selectable?: boolean;
  selected?: boolean;
  onSelectedChange?: (checked: boolean) => void;
  hidePaymentWhenChecked?: boolean;
  /**
   * Permite forzar los días restantes mostrados en el indicador,
   * ignorando el cálculo interno basado en `date`.
   * Útil cuando el `date` es un label (ej: "2025, 2024, 2023")
   * pero queremos que el knob muestre los días reales hasta la fecha de corte.
   */
  daysOverride?: number;
  /**
   * Si es true, muestra todos los años sin truncar en ValidityDate (útil en ValidityDetail)
   * Por defecto es false, mostrando solo los primeros 2 años con "..."
   */
  showAllYears?: boolean;
}

const Validity: React.FC<ValidityProps> = ({ 
  title, 
  date, 
  status = 'active',
  type = 'vehicle',
  rightIcon = null,
  amount = null,
  selectable = false,
  selected = false,
  onSelectedChange,
  hidePaymentWhenChecked = false,
  daysOverride,
  showAllYears = false,
}) => {
  const formatPrice = useCallback((value: number) => {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);
  }, []);

  const handleSelectChange = (checked: boolean) => {
    onSelectedChange?.(checked);
  };
  
  // Calcular el status final una vez para reutilizarlo
  const finalStatus = status ?? (() => {
    const { status: computedStatus } = computeDays(date);
    return computedStatus;
  })();

  const { daysLeft: computedDaysLeft } = computeDays(date);
  const daysLeft = daysOverride !== undefined ? daysOverride : computedDaysLeft;
  
  // Determinar si debe ocultar el rightSlot cuando el status es 'warning'
  const shouldHideRightSlot = finalStatus === 'warning';
  
  // Función helper para determinar el color del indicador basado en el status
  const getIndicatorColor = useCallback((status: string): string => {
    if (status === 'expired') {
      return '#F67277';
    }
    if (status === 'warning') {
      return '#F6A072';
    }
    return '#04C759';
  }, []);
  
  // ✨ Detectar si hay deudas pendientes (Tran. Municipal con años de deuda)
  const isTranMunicipal = title === 'Tran. Municipal';
  const hasPendingDebts = isTranMunicipal && 
    finalStatus === 'expired' && 
    date.includes(',') && 
    /^\d{4}(,\s*\d{4})*$/.test(date.trim());
  
  return (
    <div className={styles.container}>
      {(() => {
        const daysValue = Math.max(daysLeft ?? 0, 0);
        
        // ✨ Detectar si es "Paz y Salvo" (Tran. Municipal sin deudas)
        const isPazYSalvo = isTranMunicipal && (
          date === 'Paz y Salvo' || 
          date.toLowerCase().includes('paz y salvo') ||
          (finalStatus === 'active' && daysValue === 0 && !date.includes(','))
        );
        
        // ✨ Si es "Paz y Salvo", mostrar "Al día" en verde completo
        if (isPazYSalvo) {
          return <Indicator 
            value={365} 
            valueTemplate="Al día" 
            valueColor="#04C759"
            rangeColor="#04C759"
          />;
        }
        
        // ✨ Si hay deudas pendientes, mostrar "Pend."
        if (hasPendingDebts) {
          return <Indicator 
            value={0} 
            valueTemplate="Pend." 
            valueColor="#1BECF5"
          />;
        }
        
        // ✨ Si no hay fecha o el valor es 0, mostrar "Pend."
        if (finalStatus === 'no-date' || daysValue === 0) {
          return <Indicator 
            value={0} 
            valueTemplate="Pend." 
            valueColor="#1BECF5"
          />;
        }
        
        // Caso normal: mostrar días restantes
        return <Indicator 
          value={daysValue} 
          valueTemplate={`${daysValue} d`} 
          valueColor={getIndicatorColor(finalStatus)}
        />;
      })()}
      <ValidityDate 
        title={title}
        date={date}
        status={finalStatus as any}
        type={type}
        showAllYears={showAllYears}
      />
      {/* Ocultar rightSlot completamente cuando el status es 'warning' */}
      {!shouldHideRightSlot && (
        <div className={styles.rightSlot}>
          {/* ✨ Mostrar precio cuando hay deudas pendientes, o cuando no es "Imp. Departamental" y no se muestra el check */}
          {title !== "Imp. Departamental" && 
           (hasPendingDebts || rightIcon !== 'check') && 
           amount != null && (
            <span className={styles.price}>{formatPrice(amount)}</span>
          )}
          {/* ✨ Mostrar checkbox SOLO cuando selectable es true explícitamente (no automáticamente por deudas pendientes) */}
          {selectable && rightIcon !== 'check' && (
            <Checkbox 
              inputId={`chk_${title}`} 
              checked={selected} 
              onChange={(e) => handleSelectChange(!!e.checked)} 
              onClick={(e) => e.stopPropagation()} 
            />
          )}
          {rightIcon === 'exclamation' && (
            <i className={`pi pi-exclamation-circle ${styles.exclamation}`} aria-hidden="true" />
          )}
          {/* Mostrar check cuando rightIcon es 'check' (vigencias activas sin vencer) */}
          {rightIcon === 'check' && (
            <i className={`pi pi-check-circle ${styles.check}`} aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
};

export default Validity;
