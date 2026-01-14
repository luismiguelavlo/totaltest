"use client";

// Forzar renderizado dinámico para evitar errores durante el build estático
export const dynamic = 'force-dynamic';
// Evitar prerendering durante el build
export const revalidate = 0;

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputSwitch } from "primereact/inputswitch";
import { Dropdown } from "primereact/dropdown";
import { Card } from "primereact/card";
import { Button } from "primereact/button";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import { useToast } from "@/contexts/ToastProvider";
import styles from "./page.module.scss";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "@/app/(auth)/_components/shared/dropdownStyles";
import { useAlerts, useImmovables } from "@/hooks";
import { AlertTime } from "@/core/entities/alert.entity";

// ===== COMPONENTE REUTILIZABLE =====
interface CustomDropdownProps {
  value: string | number | null;
  options: Array<{ label: string; value: string | number }>;
  onChange: (e: { value: string | number }) => void;
  placeholder: string;
  disabled: boolean;
  className: string;
}

// Función template para el dropdown (no un componente React)
const DropdownItemTemplate = (option: { label: string; value: string | number }) => (
  <div style={DROPDOWN_ITEM_STYLE}>{option.label}</div>
);

const CustomDropdown: React.FC<CustomDropdownProps> = ({
  value,
  options,
  onChange,
  placeholder,
  disabled,
  className
}) => (
  <Dropdown
    value={value}
    options={options}
    onChange={onChange}
    placeholder={placeholder}
    className={className}
    disabled={disabled}
    itemTemplate={DropdownItemTemplate}
    panelStyle={DROPDOWN_PANEL_STYLE}
  />
);

// ===== COMPONENTE ALERT CARD REUTILIZABLE =====
interface AlertCardProps {
  title: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  timeBefore: string;
  onTimeBeforeChange: (value: string) => void;
  timeOptions: Array<{ label: string; value: string }>;
  loading?: boolean;
}

const AlertCard: React.FC<AlertCardProps> = ({
  title,
  enabled,
  onToggle,
  timeBefore,
  onTimeBeforeChange,
  timeOptions,
  loading = false
}) => (
  <Card className={styles.alertCard}>
    <div className={styles.cardContent}>
      <div className={styles.switchContainer}>
        <InputSwitch
          checked={enabled}
          onChange={(e) => onToggle(e.value)}
          className={styles.inputSwitch}
          disabled={loading}
        />
        <span className="title-secundary">
          {title}
        </span>
      </div>

      <div className={styles.dropdownContainer}>
        <CustomDropdown
          value={timeBefore}
          options={timeOptions}
          onChange={(e) => onTimeBeforeChange(String(e.value))}
          placeholder={loading ? "Cargando opciones..." : "Tiempo de anticipación"}
          className=""
          disabled={!enabled || loading}
        />
      </div>
    </div>
  </Card>
);

// ===== TIPOS REUTILIZABLES =====
type AlertConfig = {
  enabled: boolean;
  alertTimeId: string;
  configurationId?: string; // ID de la configuración existente en el backend
};

interface AlertSettings {
  vehicleAlerts: AlertConfig;
  homeServicesAlerts: AlertConfig;
}

const AlertsPage = () => {
  const router = useRouter();
  const { show } = useToast();
  const { alertTimes, userAlertTypesStatus, loading: loadingAlertTimes, error: alertTimesError, fetchUserAlertTime, createConfiguration, updateBulkConfiguration, deleteBulkConfiguration } = useAlerts();
  const { items: immovables, fetch: fetchImmovables } = useImmovables();
  
  // ===== CONFIGURACIÓN INICIAL REUTILIZABLE =====
  const defaultAlertConfig: AlertConfig = {
    enabled: false,
    alertTimeId: "",
  };

  const [alertSettings, setAlertSettings] = useState<AlertSettings>({
    vehicleAlerts: { ...defaultAlertConfig },
    homeServicesAlerts: { ...defaultAlertConfig },
  });

  const [isSaving, setIsSaving] = useState(false);

  // Cargar immovables al montar para obtener reminders
  useEffect(() => {
    fetchImmovables();
  }, [fetchImmovables]);

  // Nota: fetchUserAlertTime ya se ejecuta automáticamente en el hook useAlerts
  // No es necesario llamarlo aquí nuevamente

  // Pre-cargar configuración del usuario si ya tiene alertas configuradas
  useEffect(() => {
    if (userAlertTypesStatus) {
      // Si tiene alertas de inmuebles, pre-cargar esa configuración
      if (userAlertTypesStatus.hasImmovables && userAlertTypesStatus.immovablesAlertTime) {
        setAlertSettings(prev => ({
          ...prev,
          homeServicesAlerts: {
            enabled: true,
            alertTimeId: userAlertTypesStatus.immovablesAlertTime!.id,
            configurationId: undefined,
          },
        }));
      }
      // Si tiene alertas de vehículos, pre-cargar esa configuración
      if (userAlertTypesStatus.hasVehicles && userAlertTypesStatus.vehiclesAlertTime) {
        setAlertSettings(prev => ({
          ...prev,
          vehicleAlerts: {
            enabled: true,
            alertTimeId: userAlertTypesStatus.vehiclesAlertTime!.id,
            configurationId: undefined,
          },
        }));
      }
    }
  }, [userAlertTypesStatus]);

  // Mostrar error si falla la carga de opciones de tiempo
  useEffect(() => {
    if (alertTimesError) {
      show({
        severity: 'error',
        summary: 'Error al cargar opciones',
        detail: alertTimesError ?? 'No se pudieron cargar las opciones de tiempo de alerta.',
        life: 5000,
      });
    }
  }, [alertTimesError, show]);

  // Convertir alertTimes a opciones para el dropdown
  // Las opciones se cargan desde el endpoint /api/alerts/times
  // Crear dos listas: una para vehículos (con "1 mes antes") y otra para hogar (sin "1 mes antes")
  const allTimeOptions = useMemo(() => {
    if (!alertTimes || alertTimes.length === 0) {
      return [];
    }
    // Mapear todas las opciones del API a formato para el dropdown
    return alertTimes.map((time: AlertTime) => ({
      label: time.name, // Ejemplo: "1 día antes", "7 días antes", "15 días antes", "1 mes antes"
      value: time.id,   // UUID del alert time
    }));
  }, [alertTimes]);

  // Opciones para alertas de vehículos: incluye todas las opciones (incluyendo "1 mes antes")
  const vehicleTimeOptions = useMemo(() => {
    return allTimeOptions;
  }, [allTimeOptions]);

  // Opciones para alertas de hogar: excluye "1 mes antes"
  const homeServicesTimeOptions = useMemo(() => {
    return allTimeOptions.filter((option) => {
      // Excluir opciones que contengan "1 mes antes" (case insensitive)
      const labelLower = option.label.toLowerCase();
      return !labelLower.includes('1 mes antes') && !labelLower.includes('mes antes');
    });
  }, [allTimeOptions]);

  // ===== FUNCIÓN UNIFICADA PARA TOGGLE =====
  const handleToggle = async (type: 'vehicleAlerts' | 'homeServicesAlerts', enabled: boolean) => {
    // Solo actualizar estado local, la eliminación se hará al confirmar
    setAlertSettings(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        enabled,
      },
    }));
  };

  // ===== FUNCIÓN PARA CAMBIAR TIEMPO DE ANTICIPACIÓN =====
  const handleTimeBeforeChange = (type: 'vehicleAlerts' | 'homeServicesAlerts', value: string) => {
    setAlertSettings(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        alertTimeId: value,
      },
    }));
  };

  // ===== FUNCIONES AUXILIARES PARA handleConfirm =====

  /**
   * Determina si se deben procesar las alertas de hogar
   */
  const shouldProcessHomeAlerts = useMemo(() => {
    const initialHomeEnabled = userAlertTypesStatus?.hasImmovables ?? false;
    const initialHomeAlertTimeId = userAlertTypesStatus?.immovablesAlertTime?.id ?? "";
    const currentEnabled = alertSettings.homeServicesAlerts.enabled;
    const currentAlertTimeId = alertSettings.homeServicesAlerts.alertTimeId;
    
    return currentEnabled !== initialHomeEnabled ||
           (currentEnabled && currentAlertTimeId !== initialHomeAlertTimeId);
  }, [userAlertTypesStatus, alertSettings.homeServicesAlerts]);

  /**
   * Determina si se deben procesar las alertas vehiculares
   */
  const shouldProcessVehicleAlerts = useMemo(() => {
    const initialVehicleEnabled = userAlertTypesStatus?.hasVehicles ?? false;
    const initialVehicleAlertTimeId = userAlertTypesStatus?.vehiclesAlertTime?.id ?? "";
    const currentEnabled = alertSettings.vehicleAlerts.enabled;
    const currentAlertTimeId = alertSettings.vehicleAlerts.alertTimeId;
    
    return currentEnabled !== initialVehicleEnabled ||
           (currentEnabled && currentAlertTimeId !== initialVehicleAlertTimeId);
  }, [userAlertTypesStatus, alertSettings.vehicleAlerts]);

  /**
   * Elimina alertas de un tipo específico
   */
  const handleDeleteAlerts = async (type: "immovables" | "vehicles"): Promise<boolean> => {
    try {
      const result = await deleteBulkConfiguration(type);
      await fetchUserAlertTime();
      const typeLabel = type === "immovables" ? "servicios" : "vehiculares";
      show({
        severity: 'success',
        summary: 'Alertas eliminadas',
        detail: result.count > 0 
          ? `Se eliminaron ${result.count} alerta(s) de ${typeLabel} correctamente.`
          : `No había alertas de ${typeLabel} para eliminar.`,
        life: 5000,
      });
      return true;
    } catch (error: unknown) {
      const typeLabel = type === "immovables" ? "servicios" : "vehiculares";
      show({
        severity: 'error',
        summary: 'Error al eliminar',
        detail: (error instanceof Error ? error.message : `No se pudieron eliminar las alertas de ${typeLabel}.`),
        life: 5000,
      });
      return false;
    }
  };

  /**
   * Valida si hay alertas configuradas
   */
  const hasConfiguredAlerts = (): boolean => {
    const hasVehicleAlerts = !!(alertSettings.vehicleAlerts.enabled && alertSettings.vehicleAlerts.alertTimeId);
    const hasHomeAlerts = !!(alertSettings.homeServicesAlerts.enabled && alertSettings.homeServicesAlerts.alertTimeId);
    return hasVehicleAlerts || hasHomeAlerts;
  };

  /**
   * Verifica si se eliminaron alertas
   */
  const wasAnyAlertDeleted = (): boolean => {
    return (!alertSettings.homeServicesAlerts.enabled && !!(userAlertTypesStatus?.hasImmovables)) || 
           (!alertSettings.vehicleAlerts.enabled && !!(userAlertTypesStatus?.hasVehicles));
  };

  /**
   * Determina si hay cambios que requieren guardar
   */
  const hasChanges = useMemo(() => {
    // Verificar si hay cambios en alertas de hogar o vehiculares
    const hasAlertChanges = shouldProcessHomeAlerts || shouldProcessVehicleAlerts;
    
    // Verificar si se eliminaron alertas (desactivar una que estaba activa)
    const hasDeletions = 
      (!alertSettings.homeServicesAlerts.enabled && !!(userAlertTypesStatus?.hasImmovables)) || 
      (!alertSettings.vehicleAlerts.enabled && !!(userAlertTypesStatus?.hasVehicles));
    
    return hasAlertChanges || hasDeletions;
  }, [shouldProcessHomeAlerts, shouldProcessVehicleAlerts, alertSettings, userAlertTypesStatus]);

  /**
   * Maneja errores de configuración de alertas
   */
  const handleAlertError = (error: unknown, errorKeywords: string[], infoMessage: string): void => {
    const errorMessage = error instanceof Error ? error.message : '';
    const isExpectedError = errorKeywords.some(keyword => errorMessage.includes(keyword));
    
    show({
      severity: isExpectedError ? 'info' : 'error',
      summary: isExpectedError ? 'Sin cambios' : 'Error al guardar',
      detail: isExpectedError ? infoMessage : (errorMessage ?? 'No se pudieron guardar las configuraciones de alerta.'),
      life: 5000,
    });
  };

  /**
   * Crea alertas de hogar
   */
  const createHomeAlerts = async (): Promise<boolean> => {
    const config = alertSettings.homeServicesAlerts;
    const result = await createConfiguration({
      alertTimeId: config.alertTimeId,
      type: "immovables",
      notificationChannels: ["email", "sms"],
    });

    await fetchUserAlertTime();
    
    if (result.bulkResult) {
      show({
        severity: 'success',
        summary: 'Configuración guardada',
        detail: `Se configuraron ${result.bulkResult.count} alerta(s) de servicios correctamente.`,
        life: 5000,
      });
      return true;
    } else if (result.configuration) {
      show({
        severity: 'success',
        summary: 'Configuración guardada',
        detail: 'Se configuró la alerta correctamente.',
        life: 5000,
      });
      return true;
    }
    return false;
  };

  /**
   * Actualiza alertas de hogar
   */
  const updateHomeAlerts = async (): Promise<boolean> => {
    const config = alertSettings.homeServicesAlerts;
    const result = await updateBulkConfiguration({
      alertTimeId: config.alertTimeId,
      type: "immovables",
      notificationChannels: ["email", "sms"],
      isActive: true,
    });

    await fetchUserAlertTime();
    show({
      severity: 'success',
      summary: 'Configuración actualizada',
      detail: `Se actualizaron ${result.count} alerta(s) de servicios correctamente.`,
      life: 5000,
    });
    return true;
  };

  /**
   * Procesa alertas de hogar (crear o actualizar)
   */
  const processHomeAlerts = async (): Promise<boolean> => {
    const allReminders = immovables.flatMap(imm => imm.reminders ?? []);
    
    if (allReminders.length === 0) {
      show({
        severity: 'info',
        summary: 'Sin recordatorios',
        detail: 'Necesitas crear recordatorios de servicios en tus propiedades para configurar alertas.',
        life: 5000,
      });
      return false;
    }

    try {
      if (userAlertTypesStatus?.hasImmovables === true) {
        return await updateHomeAlerts();
      } else {
        return await createHomeAlerts();
      }
    } catch (error: unknown) {
      handleAlertError(
        error,
        ['No reminders', 'No configurations', 'already exist', '400'],
        'Todas las alertas ya están configuradas o no hay recordatorios disponibles.'
      );
      return false;
    }
  };

  /**
   * Crea alertas vehiculares
   */
  const createVehicleAlerts = async (): Promise<boolean> => {
    const config = alertSettings.vehicleAlerts;
    const result = await createConfiguration({
      alertTimeId: config.alertTimeId,
      type: "vehicles",
      notificationChannels: ["wpp"],
    });

    await fetchUserAlertTime();
    
    if (result.bulkResult) {
      show({
        severity: 'success',
        summary: 'Configuración guardada',
        detail: `Se configuraron ${result.bulkResult.count} alerta(s) vehiculares correctamente.`,
        life: 5000,
      });
      return true;
    } else if (result.configuration) {
      show({
        severity: 'success',
        summary: 'Configuración guardada',
        detail: 'Se configuró la alerta vehicular correctamente.',
        life: 5000,
      });
      return true;
    }
    return false;
  };

  /**
   * Actualiza alertas vehiculares
   */
  const updateVehicleAlerts = async (): Promise<boolean> => {
    const config = alertSettings.vehicleAlerts;
    const result = await updateBulkConfiguration({
      alertTimeId: config.alertTimeId,
      type: "vehicles",
      notificationChannels: ["wpp"],
      isActive: true,
    });

    await fetchUserAlertTime();
    show({
      severity: 'success',
      summary: 'Configuración actualizada',
      detail: `Se actualizaron ${result.count} alerta(s) vehiculares correctamente.`,
      life: 5000,
    });
    return true;
  };

  /**
   * Procesa alertas vehiculares (crear o actualizar)
   */
  const processVehicleAlerts = async (): Promise<boolean> => {
    try {
      if (userAlertTypesStatus?.hasVehicles === true) {
        return await updateVehicleAlerts();
      } else {
        return await createVehicleAlerts();
      }
    } catch (error: unknown) {
      handleAlertError(
        error,
        ['No vehicle debts', 'No configurations', 'already exist', '400'],
        'Todas las alertas vehiculares ya están configuradas o no hay deudas disponibles.'
      );
      return false;
    }
  };

  /**
   * Procesa la eliminación de alertas desactivadas
   */
  const processDeletions = async (): Promise<void> => {
    if (!alertSettings.homeServicesAlerts.enabled && userAlertTypesStatus?.hasImmovables) {
      await handleDeleteAlerts("immovables");
    }

    if (!alertSettings.vehicleAlerts.enabled && userAlertTypesStatus?.hasVehicles) {
      await handleDeleteAlerts("vehicles");
    }
  };

  /**
   * Maneja el caso cuando no hay alertas configuradas
   */
  const handleNoConfiguredAlerts = (): boolean => {
    if (!hasConfiguredAlerts()) {
      if (wasAnyAlertDeleted()) {
        router.back();
        setIsSaving(false);
        return true; // Indica que se manejó y debe retornar
      }
      show({
        severity: 'info',
        summary: 'Sin alertas configuradas',
        detail: 'Por favor, activa y selecciona un tiempo de anticipación para al menos una alerta.',
        life: 5000,
      });
      setIsSaving(false);
      return true; // Indica que se manejó y debe retornar
    }
    return false; // Indica que no se manejó, continuar con el flujo normal
  };

  /**
   * Procesa un tipo de alerta y actualiza el estado
   */
  const processAlertType = async (
    shouldProcess: boolean,
    isEnabled: boolean,
    processFunction: () => Promise<boolean>
  ): Promise<{ success: boolean; error: boolean }> => {
    if (!shouldProcess || !isEnabled) {
      return { success: false, error: false };
    }

    const success = await processFunction();
    return {
      success,
      error: !success,
    };
  };

  /**
   * Maneja el resultado del procesamiento de alertas
   */
  const handleProcessingResult = (
    homeResult: { success: boolean; error: boolean },
    vehicleResult: { success: boolean; error: boolean }
  ): void => {
    const shouldNavigateAfterSuccess = homeResult.success || vehicleResult.success;
    const encounteredError = homeResult.error ?? vehicleResult.error;

    if (shouldNavigateAfterSuccess && !encounteredError) {
      router.back();
    }
  };

  /**
   * Maneja errores generales del proceso
   */
  const handleConfirmError = (error: unknown): void => {
    show({
      severity: 'error',
      summary: 'Error al guardar',
      detail: (error instanceof Error ? error.message : 'No se pudieron guardar las configuraciones de alerta.'),
      life: 5000,
    });
  };

  const handleConfirm = async () => {
    setIsSaving(true);

    try {
      await processDeletions();

      if (handleNoConfiguredAlerts()) {
        return;
      }

      const homeResult = await processAlertType(
        shouldProcessHomeAlerts,
        alertSettings.homeServicesAlerts.enabled,
        processHomeAlerts
      );

      const vehicleResult = await processAlertType(
        shouldProcessVehicleAlerts,
        alertSettings.vehicleAlerts.enabled,
        processVehicleAlerts
      );

      handleProcessingResult(homeResult, vehicleResult);
    } catch (error: unknown) {
      handleConfirmError(error);
    } finally {
      setIsSaving(false);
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
          title="Mis alertas"
          onBack={() => router.back()}
        />

        <main className={`main-container ${styles.globalStyles}`}>
          {/* Subtítulo */}
          <p className={styles.subtitle}>
            Recibe alertas anticipadas para tus vigencias en WhatsApp
          </p>

          {/* Card de Alertas de trámites vehiculares */}
          <AlertCard
            title="Alertas de tramites vehiculares"
            enabled={alertSettings.vehicleAlerts.enabled}
            onToggle={(enabled) => handleToggle('vehicleAlerts', enabled)}
            timeBefore={alertSettings.vehicleAlerts.alertTimeId}
            onTimeBeforeChange={(value) => handleTimeBeforeChange('vehicleAlerts', value)}
            timeOptions={vehicleTimeOptions}
            loading={loadingAlertTimes}
          />

          {/* Card de Alertas de servicios hogar */}
          <AlertCard
            title="Alertas de tramites hogar"
            enabled={alertSettings.homeServicesAlerts.enabled}
            onToggle={(enabled) => handleToggle('homeServicesAlerts', enabled)}
            timeBefore={alertSettings.homeServicesAlerts.alertTimeId}
            onTimeBeforeChange={(value) => handleTimeBeforeChange('homeServicesAlerts', value)}
            timeOptions={homeServicesTimeOptions}
            loading={loadingAlertTimes}
          />

          {/* Botón de confirmar */}
          <div className="buttons">
            <Button
              onClick={handleConfirm}
              className="p-button p-button-primary"
              disabled={isSaving || loadingAlertTimes || !hasChanges}
              loading={isSaving}
            >
              <span>{isSaving ? "Guardando..." : "Confirmar"}</span>
            </Button>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default AlertsPage;
