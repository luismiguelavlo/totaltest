"use client";

import React, { useState, useEffect, useRef } from "react";
import { useVehicles, useProperties, useImmovables, useAddSoatExpiration, useAddTechnicalInspectionExpiration } from "@/hooks";
import { useToast } from "@/contexts/ToastProvider";
import { Dialog, Calendar } from "@/utils/primeReactLazy";
import { Navbar } from "@/components/commons/navbar/Navbar";
import styles from "./AddValidityDateSheet.module.scss";

interface AddValidityDateSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (isoDate: string) => void;
  entity: 'vehicle' | 'property';
  entityId: string;
  validityId: string;
  defaultDate?: string; // ISO yyyy-mm-dd cuando ya existe una fecha
  title?: string; // Título de la validez (ej: "SOAT")
  vehiclePlate?: string; // Placa del vehículo (necesaria para SOAT)
}

const AddValidityDateSheet: React.FC<AddValidityDateSheetProps> = ({ 
  open, 
  onClose, 
  onConfirm, 
  entity, 
  entityId, 
  validityId, 
  defaultDate,
  title,
  vehiclePlate
}) => {
  const [date, setDate] = useState<Date | null>(null);
  // Fecha mínima permitida: hoy (sin horas) para evitar seleccionar días anteriores
  const [minDate] = useState<Date>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { updateValidityDate: updateVehicleValidityDate } = useVehicles();
  const { updateValidityDate: updatePropertyValidityDate } = useProperties();
  const { updateReminderDueDate } = useImmovables();
  const { addSoatExpiration, loading: loadingSoat } = useAddSoatExpiration();
  const { addTechnicalInspectionExpiration, loading: loadingTechnicalInspection } = useAddTechnicalInspectionExpiration();
  const { show: showToast } = useToast();

  // Monitorear cuando cambia el prop open
  useEffect(() => {
    // Prop open monitoreado
  }, [open, entity, entityId, validityId, title, vehiclePlate]);

  useEffect(() => {
    if (open) {
      if (defaultDate) {
        // Establecer fecha por defecto cuando ya existe una seleccionada (yyyy-mm-dd)
        const [y, m, d] = defaultDate.split('-').map((v) => Number.parseInt(v, 10));
        // Crear Date en zona local para el Calendar
        setDate(new Date(y, (m ?? 1) - 1, d ?? 1));
      } else {
        setDate(null);
      }
    }
  }, [open, defaultDate]);

  /**
   * Convierte una fecha ISO (YYYY-MM-DD) a formato dd-MM-yyyy
   */
  const formatDateToDDMMYYYY = (isoDate: string): string => {
    const [year, month, day] = isoDate.split('-');
    return `${day}-${month}-${year}`;
  };

  const handleConfirm = async () => {
    if (!date) {
      return;
    }
    const iso = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString().slice(0, 10);
    
    try {
      if (entity === 'vehicle') {
        const normalizedTitle = title?.trim().toUpperCase() ?? '';
        const isSoat = normalizedTitle === 'SOAT';
        // Detectar Tec. Mecánico: puede venir como "TEC. MECÁNICO", "TECNICOMECANICO", o variaciones
        const isTechnicalInspection = 
          normalizedTitle === 'TEC. MECÁNICO' || 
          normalizedTitle === 'TECNICOMECANICO' || 
          normalizedTitle.includes('TECNICOMECANICO') ||
          normalizedTitle.includes('TEC. MEC');
        
        if (isSoat && vehiclePlate) {
          // Endpoint específico para SOAT
          const formattedDate = formatDateToDDMMYYYY(iso);
          await addSoatExpiration({
            plate: vehiclePlate,
            date: formattedDate,
          });
          // Invalidar caché para forzar recarga desde API
          const { clearVehiclesCache } = await import("@/utils/entitiesCache");
          clearVehiclesCache();
          // Actualizar también en Redux local para consistencia
          updateVehicleValidityDate(entityId, validityId, iso, true);
        } else if (isTechnicalInspection && vehiclePlate) {
          // Endpoint específico para Tecnicomecánica
          const formattedDate = formatDateToDDMMYYYY(iso);
          await addTechnicalInspectionExpiration({
            plate: vehiclePlate,
            date: formattedDate,
          });
          // Invalidar caché para forzar recarga desde API
          const { clearVehiclesCache } = await import("@/utils/entitiesCache");
          clearVehiclesCache();
          // Actualizar también en Redux local para consistencia
          updateVehicleValidityDate(entityId, validityId, iso, true);
        } else {
          // Lógica existente para otras validities de vehículos (Tran. Municipal, Imp. Departamental)
          updateVehicleValidityDate(entityId, validityId, iso, true);
        }
      } else {
        // Para propiedades, llamar al servicio /immovables/reminders/:id
        const formattedDate = formatDateToDDMMYYYY(iso);
        await updateReminderDueDate({
          reminderId: validityId,
          dueDate: formattedDate,
        });
        // También actualizar en Redux local para consistencia
        updatePropertyValidityDate(entityId, validityId, iso, true);
      }
      onConfirm(iso);
      handleClose();
    } catch (error) {
      // Mantener el modal abierto si hay error para que el usuario pueda reintentar
      const errorMessage = error instanceof Error ? error.message : 'Error al actualizar la fecha de vigencia';
      showToast({
        severity: 'error',
        summary: 'Error',
        detail: errorMessage,
      });
    }
  };

  const handleOpenCalendar = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    const input = inputRef.current ?? (e.currentTarget.querySelector('input') as HTMLInputElement);
    if (!input) return;
    
    // Verificar si el panel del calendario está visible
    const calendarPanel = document.querySelector('.p-datepicker') as HTMLElement;
    const isPanelVisible = calendarPanel && globalThis.getComputedStyle(calendarPanel).display !== 'none';
    
    // Si el panel está visible, cerrarlo primero
    if (isPanelVisible) {
      input.blur();
      // Esperar un momento antes de intentar abrir de nuevo
      setTimeout(() => {
        // Si el input no tiene foco, hacer click para abrir
        if (document.activeElement !== input) {
          input.focus();
          input.click();
        }
      }, 50);
    } else {
      // Si el panel no está visible, asegurarse de que el input no tenga foco
      // para que PrimeReact lo abra correctamente
      if (document.activeElement === input) {
        input.blur();
        setTimeout(() => {
          input.focus();
          input.click();
        }, 50);
        return;
      }
      input.focus();
      input.click();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    // Permitir activación con Enter o Space
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const input = e.currentTarget.querySelector('input') as HTMLInputElement;
      if (input) {
        input.click();
      }
    }
  };

  const handleClose = () => {
    onClose();
  };

  const handleDialogHide = () => {
    handleClose();
  };

  const handleNavbarBack = () => {
    handleClose();
  };

  return (
    <Dialog
      visible={open}
      onHide={handleDialogHide}
      dismissableMask
      blockScroll
      className={styles.sheet}
      contentClassName={styles.content}
      maskClassName={styles.mask}
      position="bottom"
      baseZIndex={1000000002000}
      draggable={false}
      resizable={false}
      showHeader={false}
      modal
    >
      <div className={styles.container}>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showShoppingCart={false}
          showMenu={false}
          showCalendar={false}
          showInfo={false}
          showRefresh={false}
          title="Fecha de vigencia"
          onBack={handleNavbarBack}
        />

        <div className={styles.body}>
          <p className="dialogSubtitle">Ingrese la fecha de vencimiento de su pago</p>

          <button
            type="button"
            className={styles.inputWrapper}
            aria-label="Seleccionar fecha de corte"
            onClick={handleOpenCalendar}
            onKeyDown={handleKeyDown}
          >
            <Calendar
              className={styles.calendar}
              value={date}
              onChange={(e) => {
                const selectedDate = e.value as Date | null;
                setDate(selectedDate);
                
                // Forzar el cierre del panel después de seleccionar una fecha
                setTimeout(() => {
                  const input = inputRef.current ?? document.querySelector(`.${styles.dateInput}`) as HTMLInputElement;
                  if (input) {
                    // Blur del input para cerrar el panel
                    input.blur();
                    
                    // Asegurarse de que el panel se cierre removiendo el foco
                    // y previniendo que se recupere automáticamente
                    const calendarPanel = document.querySelector('.p-datepicker') as HTMLElement;
                    if (calendarPanel) {
                      // Forzar el cierre del panel removiendo clases o estilos si es necesario
                      const body = document.body;
                      if (document.activeElement === input) {
                        body.focus();
                      }
                    }
                  }
                }, 100);
              }}
              onHide={() => {
                // Asegurar que el input pierda el foco cuando el panel se cierra
                const input = inputRef.current;
                if (input && document.activeElement === input) {
                  input.blur();
                }
              }}
              dateFormat="dd/mm/yy"
              placeholder="dd/mm/2025"
              readOnlyInput
              inputClassName={styles.dateInput}
              inputRef={(el) => {
                inputRef.current = el;
              }}
              minDate={minDate}
              locale="es"
              pt={{ panel: { className: styles.calendarPanel }, header: { className: styles.calendarHeader } }}
            />
            <i className={`pi pi-calendar ${styles.calendarIcon}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="p-button p-button-primary"
            aria-label="Confirmar"
            onClick={handleConfirm}
            disabled={date == null || loadingSoat || loadingTechnicalInspection}
          >
            <span>{(loadingSoat || loadingTechnicalInspection) ? 'Guardando...' : 'Confirmar'}</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
};

export default AddValidityDateSheet;


