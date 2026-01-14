export type ValidityStatus = 'no-date' | 'active' | 'expired';

/**
 * Convierte una fecha (Date object o string ISO) a formato YYYY-MM-DD
 * sin problemas de zona horaria, usando componentes locales
 * @param date - Date object o string ISO
 * @returns String en formato YYYY-MM-DD o string vacío si no es válida
 */
export const formatDateToYYYYMMDD = (date: Date | string | null | undefined): string => {
  if (!date) return '';

  let dateObj: Date;

  if (typeof date === 'string') {
    // Si es string, parsear manualmente para evitar problemas de zona horaria
    // Formato esperado: YYYY-MM-DD o ISO string
    if (date.includes('T')) {
      // Es ISO string, extraer solo la parte de fecha
      const datePart = date.split('T')[0];
      const [year, month, day] = datePart.split('-').map(Number);
      if (isNaN(year) || isNaN(month) || isNaN(day)) return '';
      // Crear fecha en zona local (no UTC)
      dateObj = new Date(year, month - 1, day);
    } else {
      // Ya es YYYY-MM-DD, parsear directamente
      const [year, month, day] = date.split('-').map(Number);
      if (isNaN(year) || isNaN(month) || isNaN(day)) return '';
      dateObj = new Date(year, month - 1, day);
    }
  } else {
    // Es Date object, usar componentes locales
    dateObj = date;
  }

  if (isNaN(dateObj.getTime())) return '';

  // Usar componentes locales para evitar problemas de zona horaria
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

/**
 * Parsea un string de fecha YYYY-MM-DD a un objeto Date usando componentes locales
 * para evitar problemas de zona horaria
 * @param dateStr - String en formato YYYY-MM-DD
 * @returns Date object o null si no es válida
 */
export const parseDateString = (dateStr: string | null | undefined): Date | null => {
  if (!dateStr) return null;

  // Parsear manualmente para evitar problemas de zona horaria
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;

  // Crear fecha en zona local (no UTC)
  const date = new Date(year, month - 1, day);

  if (isNaN(date.getTime())) return null;

  return date;
};

export const computeDays = (dateStr?: string | null): { status: ValidityStatus; daysLeft: number | null } => {
  if (!dateStr) return { status: 'no-date', daysLeft: null };

  // Usar parseDateString para evitar problemas de zona horaria
  const target = parseDateString(dateStr);
  if (!target) {
    return { status: 'no-date', daysLeft: null };
  }

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());

  const ms = targetStart.getTime() - startOfToday.getTime();
  const daysLeft = Math.ceil(ms / 86400000);
  return { status: daysLeft < 0 ? 'expired' : 'active', daysLeft };
};

/**
 * Determina si una vigencia debe mostrar el estado 'warning' basado en los días restantes
 * @param entityType - Tipo de entidad: 'vehicle' | 'property'
 * @param title - Título de la vigencia (ej: "SOAT", "Tec. Mecánico", "Imp. Departamental", "Tran. Municipal")
 * @param daysLeft - Días restantes hasta la fecha de corte
 * @returns true si debe mostrar warning, false en caso contrario
 */
export const shouldShowWarning = (
  entityType: 'vehicle' | 'property',
  title: string,
  daysLeft: number | null
): boolean => {
  if (daysLeft === null) {
    return false;
  }

  // Para propiedades: menor o igual a 7 días
  if (entityType === 'property') {
    return daysLeft <= 7 && daysLeft >= 0;
  }

  // Para vehículos: según el tipo de vigencia
  if (entityType === 'vehicle') {
    const normalizedTitle = title.trim();

    // SOAT y Tec. Mecánico: menor o igual a 7 días (1 semana)
    if (normalizedTitle === 'SOAT' || normalizedTitle === 'Tec. Mecánico') {
      return daysLeft <= 7 && daysLeft >= 0;
    }

    // Imp. Departamental y Tran. Municipal: menor o igual a 30 días (1 mes)
    if (normalizedTitle === 'Imp. Departamental' || normalizedTitle === 'Tran. Municipal') {
      return daysLeft <= 30 && daysLeft >= 0;
    }
  }

  return false;
};

/**
 * Encuentra el debt más reciente de SOAT o TECNICOMECANICO que esté expirado
 * Prioriza debts no pagados, luego el más reciente por endDate
 * @param debts - Array de debts del vehículo
 * @param debtType - Tipo de deuda a buscar ('SOAT' o 'TECNICOMECANICO')
 * @returns Debt expirado a renovar o null si no hay ninguno
 */
export const findExpiredDebtToRenew = (
  debts: Array<{ debtType: string; endDate: string | null; hasPaid: boolean }>,
  debtType: 'SOAT' | 'TECNICOMECANICO'
): { debtType: string; endDate: string; hasPaid: boolean } | null => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Filtrar debts del tipo especificado que estén expirados
  const expiredDebts = debts.filter((debt) => {
    if (debt.debtType.toUpperCase() !== debtType) return false;
    if (!debt.endDate) return false;

    const endDate = new Date(debt.endDate);
    endDate.setHours(0, 0, 0, 0);
    return endDate < today; // Expirado
  });

  if (expiredDebts.length === 0) return null;

  // Priorizar: 1) No pagados, 2) Más reciente por endDate
  const unpaid = expiredDebts.filter((d) => !d.hasPaid);
  const debtsToCheck = unpaid.length > 0 ? unpaid : expiredDebts;

  // Ordenar por endDate descendente (más reciente primero)
  debtsToCheck.sort((a, b) => {
    const dateA = new Date(a.endDate!).getTime();
    const dateB = new Date(b.endDate!).getTime();
    return dateB - dateA;
  });

  const selected = debtsToCheck[0];
  if (!selected.endDate) return null;

  return {
    debtType: selected.debtType,
    endDate: selected.endDate,
    hasPaid: selected.hasPaid,
  };
};

/**
 * Calcula la fecha de renovación agregando 1 año a la fecha de expiración
 * @param endDate - Fecha de expiración en formato ISO string
 * @returns Nueva fecha con 1 año agregado en formato dd-MM-yyyy (formato requerido por API)
 */
export const calculateRenewalDate = (endDate: string): string => {
  const date = new Date(endDate);
  if (isNaN(date.getTime())) {
    throw new Error('Fecha inválida');
  }

  // Agregar 1 año
  const newDate = new Date(date);
  newDate.setFullYear(newDate.getFullYear() + 1);

  // Formatear a dd-MM-yyyy (formato requerido por API)
  const day = String(newDate.getDate()).padStart(2, '0');
  const month = String(newDate.getMonth() + 1).padStart(2, '0');
  const year = newDate.getFullYear();

  return `${day}-${month}-${year}`;
};

/**
 * Encuentra el reminder más reciente expirado de un immovable
 * Prioriza reminders no pagados, luego el más reciente por dueDate
 * @param reminders - Array de reminders del immovable
 * @returns ID del reminder expirado a renovar o null si no hay ninguno
 */
export const findExpiredReminderToRenew = (
  reminders: Array<{ dueDate: Date | null; hasPaid: boolean; id: string }>
): string | null => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Filtrar reminders expirados y no pagados
  const expiredReminders = reminders.filter((reminder) => {
    if (!reminder.dueDate) return false;
    if (reminder.hasPaid) return false; // No renovar si ya está pagado

    const dueDate = reminder.dueDate instanceof Date ? reminder.dueDate : new Date(reminder.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today; // Expirado
  });

  if (expiredReminders.length === 0) return null;

  // Ordenar por dueDate descendente (más reciente primero)
  expiredReminders.sort((a, b) => {
    const dateA = (a.dueDate instanceof Date ? a.dueDate : new Date(a.dueDate!)).getTime();
    const dateB = (b.dueDate instanceof Date ? b.dueDate : new Date(b.dueDate!)).getTime();
    return dateB - dateA;
  });

  return expiredReminders[0].id;
};

/**
 * Calcula la fecha de renovación agregando el ciclo de facturación
 * @param dueDate - Fecha de vencimiento actual (Date o string ISO)
 * @param billingCycleDays - Días del ciclo de facturación (default: 30)
 * @returns Nueva fecha con ciclo agregado en formato dd-MM-yyyy (formato requerido por API)
 */
export const calculateReminderRenewalDate = (dueDate: Date | string, billingCycleDays: number = 30): string => {
  const date = dueDate instanceof Date ? dueDate : new Date(dueDate);
  if (isNaN(date.getTime())) {
    throw new Error('Fecha inválida');
  }

  // Agregar días del ciclo de facturación
  const newDate = new Date(date);
  newDate.setDate(newDate.getDate() + billingCycleDays);

  // Formatear a dd-MM-yyyy (formato requerido por API)
  const day = String(newDate.getDate()).padStart(2, '0');
  const month = String(newDate.getMonth() + 1).padStart(2, '0');
  const year = newDate.getFullYear();

  return `${day}-${month}-${year}`;
};

/**
 * Calcula los días restantes hasta el próximo 31 de diciembre
 *
 * Si ya pasó el 31 de diciembre del año actual, calcula hasta el 31 de diciembre del año siguiente.
 * Si aún no ha pasado, calcula hasta el 31 de diciembre del año actual.
 *
 * @returns Número de días hasta el próximo 31 de diciembre
 * @example
 * ```typescript
 * // Si hoy es 15 de junio 2025
 * calculateDaysToNextDecember31(); // 199 días (hasta 31 dic 2025)
 *
 * // Si hoy es 15 de enero 2026
 * calculateDaysToNextDecember31(); // 350 días (hasta 31 dic 2026)
 * ```
 */
export const calculateDaysToNextDecember31 = (): number => {
  const today = new Date();
  const currentYear = today.getFullYear();

  // Crear fecha: 31 de diciembre del año actual
  const december31CurrentYear = new Date(currentYear, 11, 31); // Mes 11 = Diciembre
  december31CurrentYear.setHours(23, 59, 59, 999); // Fin del día

  // Normalizar hoy a inicio del día para comparación
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Si ya pasó el 31 de diciembre del año actual
  if (startOfToday > december31CurrentYear) {
    // Usar 31 de diciembre del año siguiente
    const nextYear = currentYear + 1;
    const december31NextYear = new Date(nextYear, 11, 31);
    december31NextYear.setHours(23, 59, 59, 999);

    const diffTime = december31NextYear.getTime() - startOfToday.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Si aún no ha pasado, calcular días hasta el 31 de diciembre actual
  const diffTime = december31CurrentYear.getTime() - startOfToday.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// ===== VALIDITY DETAIL HELPER FUNCTIONS =====

import {
  INDICATOR_COLORS,
  INDICATOR_DEFAULTS,
  VALIDITY_TITLES,
  DEFAULT_PRICES,
} from '@/config/validity-detail.constants';
import type {
  IndicatorConfig,
  ValidityDataState,
  MunicipalInformationData as ValidityDetailMunicipalInfo,
  ValidityEntityType,
} from '@/types/validity-detail.types';
import type { MunicipalInformationData } from '@/store/cart/cartSlice';

/**
 * Calculates the final validity status considering alerts and debts
 *
 * @param hasDebtsFromAPI - Whether there are debts from the API
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param effectiveValidityData - Validity data state
 * @param computedStatus - Status computed from date
 * @param entity - Entity type
 * @param title - Validity title
 * @param daysLeft - Days left until expiration
 * @returns Final status string
 *
 * @example
 * ```typescript
 * const status = calculateValidityStatus(true, true, { hasDebts: true }, 'active', 'vehicle', 'Tran. Municipal', 30);
 * // Returns: 'expired'
 * ```
 */
export const calculateValidityStatus = (
  hasDebtsFromAPI: boolean,
  isTranMunicipal: boolean,
  effectiveValidityData: ValidityDataState | null,
  computedStatus: string,
  entity: string,
  title: string,
  daysLeft: number | null
): string => {
  // For "Tran. Municipal", prioritize status based on debts, not computedStatus
  // This is necessary because "Paz y Salvo" or "2025, 2024" cannot be parsed and computeDays returns 'no-date'
  if (isTranMunicipal) {
    if (hasDebtsFromAPI) {
      // Has debts → red (expired)
      return 'expired';
    }
    if (effectiveValidityData && !effectiveValidityData.hasDebts) {
      // No debts (Paz y Salvo) → green (active)
      return 'active';
    }
  }

  // For other cases, use normal logic
  if (computedStatus === 'no-date' || computedStatus === 'expired') {
    return computedStatus;
  }

  if (shouldShowWarning(entity as 'property' | 'vehicle', title, daysLeft)) {
    return 'warning';
  }

  return computedStatus;
};

/**
 * Gets the indicator color based on status
 *
 * @param status - Current validity status
 * @returns Color string for the indicator value
 */
export const getIndicatorValueColor = (status: string): string => {
  if (status === 'expired') {
    return INDICATOR_COLORS.RED;
  }
  if (status === 'warning') {
    return INDICATOR_COLORS.ORANGE;
  }
  return INDICATOR_COLORS.GREEN;
};

/**
 * Calculates the indicator props based on validity state
 *
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param hasDebtsFromAPI - Whether there are debts from the API
 * @param isPazYSalvo - Whether the validity is "Paz y Salvo"
 * @param status - Current validity status
 * @param daysLeft - Days left until expiration
 * @returns Indicator configuration object
 *
 * @example
 * ```typescript
 * const props = calculateIndicatorProps(true, false, true, 'active', 365);
 * // Returns: { value: 365, valueTemplate: 'Al día', valueColor: '#04C759', rangeColor: '#04C759' }
 * ```
 */
export const calculateIndicatorProps = (
  isTranMunicipal: boolean,
  hasDebtsFromAPI: boolean,
  isPazYSalvo: boolean,
  status: string,
  daysLeft: number | null
): IndicatorConfig => {
  // When there are pending validities (debts), show "Pend."
  if (isTranMunicipal && hasDebtsFromAPI) {
    return INDICATOR_DEFAULTS.PENDING;
  }

  // When it's "Paz y Salvo", show "Al día" and everything in green
  if (isTranMunicipal && isPazYSalvo) {
    return INDICATOR_DEFAULTS.UP_TO_DATE;
  }

  // When there's no date, show "Pend."
  if (status === 'no-date') {
    return INDICATOR_DEFAULTS.PENDING;
  }

  const value = Math.max(daysLeft ?? 0, 0);
  const valueColor = getIndicatorValueColor(status);

  // If value is 0, show "Pend." instead of "0d"
  const valueTemplate = value === 0 ? INDICATOR_DEFAULTS.PENDING.valueTemplate : `${value} d`;

  return {
    value,
    valueTemplate,
    valueColor,
    rangeColor: INDICATOR_COLORS.BACKGROUND,
  };
};

/**
 * Determines if the check icon should be shown
 *
 * @param hasDebtsFromAPI - Whether there are debts from the API
 * @param isPaid - Whether the validity is paid
 * @param isUpToDate - Whether the validity is up to date
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param effectiveValidityData - Validity data state
 * @returns true if check should be shown
 */
export const shouldShowCheck = (
  hasDebtsFromAPI: boolean,
  isPaid: boolean,
  isUpToDate: boolean,
  isTranMunicipal: boolean,
  effectiveValidityData: ValidityDataState | null
): boolean => {
  if (hasDebtsFromAPI) {
    return false;
  }

  if (isPaid === true || isUpToDate === true) {
    return true;
  }

  return !!(isTranMunicipal && effectiveValidityData && !effectiveValidityData.hasDebts);
};

/**
 * Gets the default price for a validity
 *
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param totalDebtAmount - Total debt amount from API
 * @returns Default price
 */
export const getDefaultPrice = (isTranMunicipal: boolean, totalDebtAmount: number | null): number => {
  if (isTranMunicipal && totalDebtAmount !== null) {
    return totalDebtAmount;
  }
  return DEFAULT_PRICES.SOAT;
};

/**
 * Determines if a validity is paid
 *
 * @param entity - Entity type
 * @param realValidity - Real validity data (can be ValidityData or object with hasPaid)
 * @returns true if the validity is paid
 */
export const getIsPaid = (entity: string, realValidity: unknown): boolean => {
  if (!realValidity || typeof realValidity !== 'object' || realValidity === null) {
    return false;
  }
  if (!('hasPaid' in realValidity)) {
    return false;
  }
  const hasPaid = (realValidity as { hasPaid?: boolean }).hasPaid;
  return hasPaid ?? false;
};

/**
 * Maps municipal information to a plain object array
 * Converts validity from string | number to number for cart compatibility
 *
 * @param municipalInformation - Array of municipal information (from validity-detail types)
 * @returns Mapped array of plain objects (for cart slice)
 */
export const mapMunicipalInformation = (
  municipalInformation: ValidityDetailMunicipalInfo[] | undefined
): MunicipalInformationData[] => {
  return (municipalInformation ?? []).map((m) => {
    // Convert validity to number: string -> number, number -> number
    let validityNumber: number;
    if (typeof m.validity === 'string') {
      const parsed = Number.parseInt(m.validity, 10);
      validityNumber = Number.isNaN(parsed) ? 0 : parsed;
    } else {
      validityNumber = m.validity;
    }

    return {
      validity: validityNumber,
      liquidationNumber: m.liquidationNumber,
      invoiceCode: m.invoiceCode,
      totalTransit: m.totalTransit,
      totalConsortium: m.totalConsortium,
      transitSystem: m.transitSystem,
      plate: m.plate,
      registrationMunicipality: m.registrationMunicipality,
      observation: m.observation,
    };
  });
};

/**
 * Checks if the title is "Tran. Municipal"
 *
 * @param title - Validity title
 * @returns true if the title is "Tran. Municipal"
 */
export const isTranMunicipalTitle = (title: string): boolean => {
  return title === VALIDITY_TITLES.TRAN_MUNICIPAL;
};

/**
 * Checks if the title is "Imp. Departamental"
 *
 * @param title - Validity title
 * @returns true if the title is "Imp. Departamental"
 */
export const isImpDepartamentalTitle = (title: string): boolean => {
  return title === VALIDITY_TITLES.IMP_DEPARTAMENTAL;
};

/**
 * Determines if the validity has real debt
 *
 * @param effectiveValidityData - Validity data state
 * @returns true if there is real debt (hasDebts true or totalAmount > 0)
 */
export const hasRealDebt = (effectiveValidityData: ValidityDataState | null): boolean => {
  if (!effectiveValidityData) {
    return false;
  }
  return (
    effectiveValidityData.hasDebts === true ||
    (effectiveValidityData.totalAmount !== undefined && effectiveValidityData.totalAmount > 0)
  );
};

/**
 * Determines if the validity is "Paz y Salvo"
 *
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param effectiveValidityData - Validity data state
 * @param displayDate - Display date string
 * @returns true if the validity is "Paz y Salvo"
 */
export const isPazYSalvoStatus = (
  isTranMunicipal: boolean,
  effectiveValidityData: ValidityDataState | null,
  displayDate: string
): boolean => {
  if (!isTranMunicipal) {
    return false;
  }

  const hasDebt = hasRealDebt(effectiveValidityData);

  return (
    (effectiveValidityData && !hasDebt) ||
    displayDate === 'Paz y Salvo' ||
    displayDate.toLowerCase().includes('paz y salvo')
  );
};

/**
 * Extracts unique validity years from municipal information
 *
 * @param municipalInformation - Array of municipal information (accepts both validity-detail and cart types)
 * @returns Array of unique years sorted descending, or null if empty
 */
export const extractValidityYears = (
  municipalInformation: ValidityDetailMunicipalInfo[] | MunicipalInformationData[] | undefined
): string[] | null => {
  if (!municipalInformation || municipalInformation.length === 0) {
    return null;
  }

  const years = municipalInformation
    .map((m) => {
      const validity = m.validity;
      if (validity == null || validity === undefined) {
        return null;
      }
      const yearStr = String(validity).trim();
      return yearStr === '' ? null : yearStr;
    })
    .filter((year): year is string => year !== null);

  // Remove duplicates and sort descending
  const uniqueYearsSet = Array.from(new Set<string>(years));
  const uniqueYears: string[] = uniqueYearsSet.toSorted((a, b) => {
    const yearA = Number.parseInt(a, 10);
    const yearB = Number.parseInt(b, 10);
    if (Number.isNaN(yearA) || Number.isNaN(yearB)) return 0;
    return yearB - yearA;
  });

  return uniqueYears.length > 0 ? uniqueYears : null;
};

/**
 * Formats the display date for a validity
 *
 * @param isTranMunicipal - Whether this is a "Tran. Municipal" validity
 * @param effectiveValidityData - Validity data state
 * @param validityYears - Array of validity years
 * @param cachedDebtYears - Cached debt years
 * @param actualValidityDate - Actual validity date
 * @returns Formatted display date string
 */
export const formatDisplayDate = (
  isTranMunicipal: boolean,
  effectiveValidityData: ValidityDataState | null,
  validityYears: string[] | null,
  cachedDebtYears: number[] | undefined,
  actualValidityDate: string | undefined
): string => {
  const hasDebt = hasRealDebt(effectiveValidityData);

  // If there's real debt, show the years or "Pend." if no years
  if (isTranMunicipal && hasDebt) {
    if (validityYears && validityYears.length > 0) {
      // Only years separated by commas (ValidityDate will add "Vig." automatically)
      return validityYears.join(', ');
    }
    // If there's debt but no specific years, try to use debtYears from cache
    if (cachedDebtYears && cachedDebtYears.length > 0) {
      return cachedDebtYears.toSorted((a, b) => b - a).join(', ');
    }
    // If no years, return empty string (will show "Pend." in indicator)
    return '';
  }

  // If it's "Tran. Municipal" and NO debts (neither hasDebts nor totalAmount > 0), show "Paz y Salvo"
  if (isTranMunicipal && effectiveValidityData && !hasDebt) {
    return 'Paz y Salvo';
  }

  // If there are years from API (even if debt not explicitly marked), show them
  if (validityYears && validityYears.length > 0) {
    return validityYears.join(', ');
  }

  // If no years from API, use normal date (will be formatted by ValidityDate)
  return actualValidityDate ?? '';
};

/**
 * Creates a cart item ID
 *
 * @param entity - Entity type
 * @param entityId - Entity ID
 * @param validityId - Validity ID
 * @returns Cart item ID string
 */
export const createCartItemId = (entity: ValidityEntityType, entityId: string, validityId: string): string => {
  return `${entity}:${entityId}:${validityId}`;
};
