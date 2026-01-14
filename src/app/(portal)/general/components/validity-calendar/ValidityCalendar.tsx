"use client";

import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { Calendar } from "@/utils/primeReactLazy";
import CardValidities from "@/app/(portal)/_components/card-validities/CardValidities";
import { useImmovables, usePropertyIcons, useAuth, usePaymentCalendar } from "@/hooks";
import { ValidityData } from "@/types/validity.types";

// Type alias para el status de validez
type ValidityStatusType = 'active' | 'expired' | 'no-date' | 'pending' | 'warning';
import styles from "./ValidityCalendar.module.scss";
import { computeDays, formatDateToYYYYMMDD, parseDateString, shouldShowWarning } from "@/utils/validities";
import EntitySummary from "../EntitySummary/EntitySummary";
import { usePropertiesData, useVehiclesData } from "./hooks/useValidityCalendarData";
import { formatMonthYear, getDayFromDate, isSameMonthAndYear } from "./utils";

interface ValidityCalendarProps {
  onClose: () => void;
}

const ValidityCalendar: React.FC<ValidityCalendarProps> = ({ onClose }) => {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [showCalendar, setShowCalendar] = useState(true);
  const { paymentCalendar, loading: loadingCalendar, fetchPaymentCalendar } = usePaymentCalendar();
  const { items: immovables, fetch: fetchProperties, loading: loadingProperties } = useImmovables();
  const { getIcon } = usePropertyIcons();
  const { isAuthenticated, isGuestMode } = useAuth();
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  
  // Refs para evitar múltiples ejecuciones
  const hasLoadedDataRef = useRef(false);

  // Obtener el mes y año del selectedDate para filtrar las vigencias
  const currentMonth = useMemo(() => {
    return selectedDate ? selectedDate.getMonth() + 1 : new Date().getMonth() + 1; // getMonth() retorna 0-11, necesitamos 1-12
  }, [selectedDate]);

  const currentYear = useMemo(() => {
    return selectedDate ? selectedDate.getFullYear() : new Date().getFullYear();
  }, [selectedDate]);

  // Cargar datos al montar el componente y cuando cambie el mes
  useEffect(() => {
    if (!isGuestMode && isAuthenticated) {
      fetchPaymentCalendar(currentMonth, currentYear);
      if (!hasLoadedDataRef.current) {
        hasLoadedDataRef.current = true;
        fetchProperties();
      }
    }
  }, [isGuestMode, isAuthenticated, currentMonth, currentYear, fetchPaymentCalendar, fetchProperties]);

  // Transformar immovables a PropertyData usando hook personalizado
  const properties = usePropertiesData(immovables, getIcon);

  // Helper: Determinar el rightIcon basado en isManual y showCheck
  const getRightIcon = useCallback((isManual: boolean, showCheck: boolean): 'exclamation' | 'check' | null => {
    if (isManual) {
      return 'exclamation';
    }
    if (showCheck) {
      return 'check';
    }
    return null;
  }, []);

  // Transformar payment calendar a formato VehicleData usando hook personalizado
  const vehicles = useVehiclesData(paymentCalendar);

  // Handlers para navegación - Declarados antes de los callbacks que los usan
  const handleVehicleClick = useCallback((vehicleId: string, validityId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    const validity = vehicle?.validities.find(v => v.id === validityId);
    const title = validity?.title ?? 'Vigencia';
    const encodedTitle = encodeURIComponent(title);
    router.push(`/general/validities/detail?title=${encodedTitle}&entity=vehicle&id=${encodeURIComponent(vehicleId)}&validityId=${encodeURIComponent(validityId)}`);
  }, [router, vehicles]);

  const handlePropertyClick = useCallback((propertyId: string, validityId: string) => {
    const property = properties.find(p => p.id === propertyId);
    const validity = property?.validities.find(v => v.id === validityId);
    const title = validity?.title ?? 'Vigencia';
    const encodedTitle = encodeURIComponent(title);
    router.push(`/general/validities/detail?title=${encodedTitle}&entity=property&id=${encodeURIComponent(propertyId)}&validityId=${encodeURIComponent(validityId)}`);
  }, [router, properties]);

  // Helper: Calcular propiedades de vigencia de vehículo
  const calculateVehicleValidityProps = useCallback((validity: any, vehicle: any) => {
    const id = `vehicle:${vehicle.id}:${validity.id}`;
    const isManual = !!validity?.manual;
    const isSelected = !!selectedMap[id];
    const isImpDepartamental = validity.title === "Imp. Departamental";
    const { status: computedStatus, daysLeft } = computeDays(validity.date);
    const isUpToDate = computedStatus === 'active' && daysLeft !== null && daysLeft >= 0;
    const showCheck = isUpToDate;
    
    // Función helper para determinar el status final
    const getFinalStatus = (): ValidityStatusType => {
      if (computedStatus === 'no-date' || computedStatus === 'expired') {
        return computedStatus;
      }
      if (shouldShowWarning('vehicle', validity.title, daysLeft)) {
        return 'warning';
      }
      return (validity.status as ValidityStatusType) ?? 'active';
    };
    
    const finalStatus = getFinalStatus();

    return {
      id,
      isManual,
      isSelected,
      isImpDepartamental,
      showCheck,
      finalStatus,
    };
  }, [selectedMap]);

  // Helper: Renderizar vigencia de vehículo
  const renderVehicleValidity = useCallback((validity: any, vehicle: any) => {
    const { id, isManual, isSelected, isImpDepartamental, showCheck, finalStatus } = 
      calculateVehicleValidityProps(validity, vehicle);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleVehicleClick(vehicle.id, validity.id);
      }
    };

    return (
      <button
        type="button"
        key={validity.id} 
        className={styles.validityRow} 
        aria-label={`Ver detalles de ${validity.title} del vehículo ${vehicle.plate}`}
        onClick={() => handleVehicleClick(vehicle.id, validity.id)}
        onKeyDown={handleKeyDown}
      >
        <CardValidities.Validities.Validity
          title={validity.title}
          date={validity.date}
          status={finalStatus}
          type="vehicle"
          rightIcon={getRightIcon(isManual, showCheck)}
          amount={isManual || isImpDepartamental ? null : undefined}
          selectable={!isManual}
          selected={!isManual && isSelected}
          onSelectedChange={(checked) => setSelectedMap((prev) => ({ ...prev, [id]: checked }))}
          hidePaymentWhenChecked={isManual}
        />
      </button>
    );
  }, [calculateVehicleValidityProps, handleVehicleClick, setSelectedMap, getRightIcon]);

  // Helper: Calcular propiedades de vigencia de propiedad
  const calculatePropertyValidityProps = useCallback((validity: any, property: any) => {
    const id = `property:${property.id}:${validity.id}`;
    const isManual = !!validity?.manual;
    const isSelected = !!selectedMap[id];
    const isImpDepartamental = validity.title === "Imp. Departamental";
    const realReminder = immovables
      .find(imm => imm.id === property.id)
      ?.reminders.find(rem => rem.id === validity.id);
    const isPaid = realReminder?.hasPaid ?? false;
    const { status: computedStatus, daysLeft } = computeDays(validity.date);
    const isUpToDate = computedStatus === 'active' && daysLeft !== null && daysLeft >= 0;
    const showCheck = isPaid === true || isUpToDate === true;
    
    // Función helper para determinar el status final
    const getFinalStatus = (): ValidityStatusType => {
      if (computedStatus === 'no-date' || computedStatus === 'expired') {
        return computedStatus;
      }
      if (shouldShowWarning('property', validity.title, daysLeft)) {
        return 'warning';
      }
      return (validity.status as ValidityStatusType) ?? 'active';
    };
    
    const finalStatus = getFinalStatus();

    return {
      id,
      isManual,
      isSelected,
      isImpDepartamental,
      showCheck,
      finalStatus,
    };
  }, [selectedMap, immovables]);

  // Helper: Renderizar vigencia de propiedad
  const renderPropertyValidity = useCallback((validity: any, property: any) => {
    const { id, isManual, isSelected, isImpDepartamental, showCheck, finalStatus } = 
      calculatePropertyValidityProps(validity, property);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handlePropertyClick(property.id, validity.id);
      }
    };

    return (
      <button
        type="button"
        key={validity.id} 
        className={styles.validityRow} 
        aria-label={`Ver detalles de ${validity.title} de la propiedad ${property.propertyName}`}
        onClick={() => handlePropertyClick(property.id, validity.id)}
        onKeyDown={handleKeyDown}
      >
        <CardValidities.Validities.Validity
          title={validity.title}
          date={validity.date}
          status={finalStatus}
          type="property"
          rightIcon={getRightIcon(isManual, showCheck)}
          amount={isManual || isImpDepartamental ? null : undefined}
          selectable={!isManual}
          selected={!isManual && isSelected}
          onSelectedChange={(checked) => setSelectedMap((prev) => ({ ...prev, [id]: checked }))}
          hidePaymentWhenChecked={isManual}
        />
      </button>
    );
  }, [calculatePropertyValidityProps, handlePropertyClick, setSelectedMap, getRightIcon]);

  const handleDateHeaderClick = useCallback((date: string) => {
    setExpandedDate(prev => prev === date ? null : date);
  }, []);

  const sameMonthAndYear = useCallback((dateStr?: string | null): boolean => {
    return isSameMonthAndYear(dateStr, selectedDate);
  }, [selectedDate]);

  const vehiclesByMonth = useMemo(() => {
    return vehicles
      .map((v) => ({
        ...v,
        validities: (v.validities ?? []).filter((val) => sameMonthAndYear(val?.date)),
      }))
      .filter((v) => (v.validities ?? []).length > 0);
  }, [vehicles, sameMonthAndYear]);

  const propertiesByMonth = useMemo(() => {
    return properties
      .map((p) => ({
        ...p,
        validities: (p.validities ?? []).filter((val: any) => sameMonthAndYear(val?.date)),
      }))
      .filter((p) => (p.validities ?? []).length > 0);
  }, [properties, sameMonthAndYear]);


  // Helper: Crear o obtener grupo de fecha
  const getOrCreateDateGroup = useCallback((
    dateMap: Map<string, {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    }>,
    dateKey: string
  ) => {
    if (!dateMap.has(dateKey)) {
      dateMap.set(dateKey, {
        date: dateKey,
        day: getDayFromDate(dateKey),
        monthYear: formatMonthYear(dateKey),
        vehicles: [],
        properties: [],
      });
    }
    return dateMap.get(dateKey)!;
  }, [formatMonthYear, getDayFromDate]);

  // Helper: Agregar vigencia de vehículo al grupo de fecha
  const addVehicleValidityToDateGroup = useCallback((
    dateGroup: {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    },
    vehicle: typeof vehiclesByMonth[0],
    validity: any
  ) => {
    const existingVehicle = dateGroup.vehicles.find(v => v.id === vehicle.id);
    if (!existingVehicle) {
      dateGroup.vehicles.push({
        ...vehicle,
        validities: [validity],
      });
    } else {
      existingVehicle.validities.push(validity);
    }
  }, []);

  // Helper: Agregar vigencia de propiedad al grupo de fecha
  const addPropertyValidityToDateGroup = useCallback((
    dateGroup: {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    },
    property: typeof propertiesByMonth[0],
    validity: any
  ) => {
    const existingProperty = dateGroup.properties.find(p => p.id === property.id);
    if (!existingProperty) {
      dateGroup.properties.push({
        ...property,
        validities: [validity],
      });
    } else {
      existingProperty.validities.push(validity);
    }
  }, []);

  // Helper: Procesar vehículos por fecha
  const processVehiclesByDate = useCallback((
    dateMap: Map<string, {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    }>
  ) => {
    vehiclesByMonth.forEach((vehicle) => {
      vehicle.validities.forEach((validity) => {
        if (!validity.date) return;
        const dateKey = validity.date;
        const dateGroup = getOrCreateDateGroup(dateMap, dateKey);
        addVehicleValidityToDateGroup(dateGroup, vehicle, validity);
      });
    });
  }, [vehiclesByMonth, getOrCreateDateGroup, addVehicleValidityToDateGroup]);

  // Helper: Procesar propiedades por fecha
  const processPropertiesByDate = useCallback((
    dateMap: Map<string, {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    }>
  ) => {
    propertiesByMonth.forEach((property) => {
      property.validities.forEach((validity: any) => {
        if (!validity.date) return;
        const dateKey = validity.date;
        const dateGroup = getOrCreateDateGroup(dateMap, dateKey);
        addPropertyValidityToDateGroup(dateGroup, property, validity);
      });
    });
  }, [propertiesByMonth, getOrCreateDateGroup, addPropertyValidityToDateGroup]);

  // Agrupar todas las vigencias por fecha
  const validitiesByDate = useMemo(() => {
    const dateMap = new Map<string, {
      date: string;
      day: string;
      monthYear: string;
      vehicles: typeof vehiclesByMonth;
      properties: typeof propertiesByMonth;
    }>();

    processVehiclesByDate(dateMap);
    processPropertiesByDate(dateMap);

    // Ordenar por fecha (ascendente)
    return Array.from(dateMap.values()).sort((a, b) => {
      return a.date.localeCompare(b.date);
    });
  }, [processVehiclesByDate, processPropertiesByDate]);

  // Obtener todas las fechas con vigencias para seleccionarlas en el calendario
  const datesWithValidities = useMemo(() => {
    const dates: Date[] = [];
    validitiesByDate.forEach((dateGroup) => {
      // ✨ Usar helper para evitar problemas de zona horaria
      const date = parseDateString(dateGroup.date);
      if (date) {
        dates.push(date);
      }
    });
    return dates;
  }, [validitiesByDate]);

  // Actualizar fechas seleccionadas cuando cambien las fechas con vigencias
  useEffect(() => {
    if (datesWithValidities.length > 0) {
      setSelectedDates(datesWithValidities);
    }
  }, [datesWithValidities]);

  // Helper: Obtener fecha de la celda del calendario
  const getCellDate = useCallback((dayText: string): string | null => {
    const currentMonth = selectedDate?.getMonth() ?? new Date().getMonth();
    const currentYear = selectedDate?.getFullYear() ?? new Date().getFullYear();
    const day = parseInt(dayText, 10);
    
    if (isNaN(day)) return null;

    const cellDate = new Date(currentYear, currentMonth, day);
    return formatDateToYYYYMMDD(cellDate);
  }, [selectedDate]);

  // Helper: Procesar celda del calendario
  const processCalendarCell = useCallback((
    cell: Element,
    datesWithValidities: Date[]
  ) => {
    const dayElement = cell.querySelector('.p-datepicker-day');
    if (!dayElement) return;

    const dayText = dayElement.textContent?.trim();
    if (!dayText) return;

    const dateStr = getCellDate(dayText);
    if (!dateStr) return;

    const hasValidity = datesWithValidities.some(d => formatDateToYYYYMMDD(d) === dateStr);
    
    if (hasValidity) {
      dayElement.classList.add('dateWithValidity');
    } else {
      dayElement.classList.remove('dateWithValidity');
    }
  }, [getCellDate]);

  // Helper: Resaltar fechas con vigencias
  const highlightDates = useCallback(() => {
    const calendarElement = document.querySelector(`.${styles.calendar}`);
    if (!calendarElement) return;

    const cells = calendarElement.querySelectorAll('.p-datepicker-calendar tbody td');
    cells.forEach((cell) => {
      processCalendarCell(cell, datesWithValidities);
    });
  }, [datesWithValidities, processCalendarCell]);

  // Resaltar fechas con vigencias en el calendario
  useEffect(() => {
    if (!showCalendar || datesWithValidities.length === 0) return;

    const timeoutId = setTimeout(highlightDates, 100);
    return () => clearTimeout(timeoutId);
  }, [showCalendar, datesWithValidities, highlightDates]);

  // Inicializar selección: todas las vigencias visibles (no manuales) seleccionadas
  // Usar useRef para trackear las keys anteriores y evitar actualizaciones innecesarias
  const previousKeysRef = useRef<string>('');
  
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    vehiclesByMonth.forEach((v: any) => (v.validities ?? []).forEach((val: any) => {
      if (!val?.manual) initial[`vehicle:${v.id}:${val.id}`] = true;
    }));
    propertiesByMonth.forEach((p: any) => (p.validities ?? []).forEach((val: any) => {
      if (!val?.manual) initial[`property:${p.id}:${val.id}`] = true;
    }));
    
    // Solo actualizar si hay cambios reales en las keys
    const newKeys = Object.keys(initial).sort((a, b) => a.localeCompare(b)).join(',');
    
    if (previousKeysRef.current !== newKeys) {
      previousKeysRef.current = newKeys;
      setSelectedMap(initial);
    }
  }, [vehiclesByMonth, propertiesByMonth]);

  return (
    <>
      <Navbar
        showTitle
        showButtonBack
        showButtonRight={false}
        showShoppingCart={false}
        showMenu={false}
        showCalendar={false}
        showInfo={false}
        showRefresh={false}
        title="Calendario de vigencias"
        addButtonLabel={showCalendar ? "Ocultar" : "Mostrar"}
        onBack={onClose}
        onAdd={() => setShowCalendar(!showCalendar)}
      />
      <div className={`entity--vehicle main-container-flex`}>
        
          {/* Calendar Panel */}
          {showCalendar && (
            <div className={styles.calendarWrapper} data-validity-dates={datesWithValidities.map(d => formatDateToYYYYMMDD(d)).join(',')}>
              <Calendar
                value={selectedDates}
                onChange={(e) => {
                  if (Array.isArray(e.value)) {
                    // Filtrar valores null y asegurar que solo sean Date[]
                    const validDates = e.value
                      .filter((date): date is Date => date !== null)
                      .map((date) => date as Date);
                    setSelectedDates(validDates);
                    // Actualizar selectedDate para navegación si hay fechas seleccionadas
                    if (validDates.length > 0) {
                      setSelectedDate(validDates[validDates.length - 1]);
                    }
                  }
                }}
                dateFormat="dd/mm/yy"
                inline
                className={styles.calendar}
                selectionMode="multiple"
                viewDate={selectedDate ?? new Date()}
                onViewDateChange={(e) => {
                  if (e.value) {
                    setSelectedDate(e.value);
                  }
                }}
                locale="es"
              />
            </div>
          )}

          {/* Próximas vigencias del mes */}
          <h3 className="subtitle">Vigencias del mes</h3>
          
          {/* Loading state */}
          {loadingCalendar && (
            <div className={styles.loadingState}>
              <p>Cargando calendario de vigencias...</p>
            </div>
          )}

          {/* Mensaje cuando no hay datos - Solo mostrar cuando ambas APIs hayan terminado de cargar */}
          {!loadingCalendar && !loadingProperties && vehiclesByMonth.length === 0 && propertiesByMonth.length === 0 && (
            <div className={styles.emptyState}>
              <p>No hay vigencias para el mes seleccionado</p>
              <p className={styles.emptyStateMessage}>
                Selecciona otro mes o verifica que tengas vehículos y propiedades con vigencias configuradas.
              </p>
            </div>
          )}
          
          {/* Agrupar por fecha - Mostrar tan pronto como el calendario esté cargado, sin esperar propiedades */}
          {!loadingCalendar && validitiesByDate.length > 0 && validitiesByDate.map((dateGroup) => {
            const isExpanded = expandedDate === dateGroup.date;
            
            return (
              <React.Fragment key={dateGroup.date}>
                {/* Header de fecha - Clickable para expandir/colapsar */}
                <button
                  type="button"
                  className={styles.dateHeader}
                  onClick={() => handleDateHeaderClick(dateGroup.date)}
                  aria-expanded={isExpanded}
                  aria-controls={`validities-${dateGroup.date}`}
                >
                  <div className={styles.dateDayCircle}>
                    <span className={styles.dateDayText}>{dateGroup.day}</span>
                  </div>
                  <span className={styles.dateMonthYear}>{dateGroup.monthYear}</span>
                  <div className={styles.chevronButton}>
                    <i 
                      className={`pi ${isExpanded ? 'pi-chevron-left' : 'pi-chevron-down'} ${styles.chevronIcon}`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {/* Vigencias - Solo mostrar si está expandido */}
                {isExpanded && (
                  <div 
                    id={`validities-${dateGroup.date}`}
                    className={styles.validitiesList}
                  >
                    {/* Vehículos de esta fecha */}
                    {dateGroup.vehicles.map((vehicle) => (
                      <div key={vehicle.id}>
                        <CardValidities>
                          <CardValidities.VehiclesHeader
                            variant="lista"
                            vehicle={{
                              type: vehicle.type,
                              image: vehicle.image,
                              plate: vehicle.plate,
                            }}
                          />
                          <EntitySummary.Vehicle vehicle={vehicle} />
                          <CardValidities.Validities variant="fullWidth">
                            {vehicle.validities.map((validity: ValidityData) => renderVehicleValidity(validity, vehicle))}
                          </CardValidities.Validities>
                        </CardValidities>
                      </div>
                    ))}

                    {/* Propiedades de esta fecha */}
                    {dateGroup.properties.map((property) => (
                      <div key={property.id} className="entity--property">
                        <CardValidities>
                          <CardValidities.PropertyHeader
                            variant="lista"
                            property={{
                              propertyName: property.propertyName,
                              image: property.image,
                            }}
                          />
                          <EntitySummary.Property property={property} />
                          <CardValidities.Validities variant="fullWidth">
                            {property.validities.map((validity: ValidityData) => renderPropertyValidity(validity, property))}
                          </CardValidities.Validities>
                        </CardValidities>
                      </div>
                    ))}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
    
    </>
  );
};

export { ValidityCalendar };
