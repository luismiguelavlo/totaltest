/**
 * Constants for ValidityDetail component and related hooks
 *
 * Centralizes all magic numbers, colors, and labels used in the validity detail flow.
 * This follows the DRY principle and makes maintenance easier.
 *
 * @module ValidityDetailConstants
 * @since 1.0.0
 */

// ===== INDICATOR COLORS =====

/**
 * Colors used in the validity indicator component
 * @example
 * ```typescript
 * import { INDICATOR_COLORS } from '@/config/validity-detail.constants';
 * 
 * const color = status === 'expired' ? INDICATOR_COLORS.RED : INDICATOR_COLORS.GREEN;
 * ```
 */
export const INDICATOR_COLORS = {
  /** Cyan color for pending/unknown states */
  CYAN: '#1BECF5',
  /** Green color for active/up-to-date states */
  GREEN: '#04C759',
  /** Red color for expired states */
  RED: '#F67277',
  /** Orange color for warning states */
  ORANGE: '#F6A072',
  /** Background color for the indicator range */
  BACKGROUND: 'rgba(2, 15, 29, 0.75)',
} as const;

/**
 * Type for indicator color keys
 */
export type IndicatorColorKey = keyof typeof INDICATOR_COLORS;

// ===== VALIDITY LABELS =====

/**
 * Labels displayed in the validity indicator and cards
 * @example
 * ```typescript
 * import { VALIDITY_LABELS } from '@/config/validity-detail.constants';
 * 
 * const label = hasDebts ? VALIDITY_LABELS.PENDING : VALIDITY_LABELS.UP_TO_DATE;
 * ```
 */
export const VALIDITY_LABELS = {
  /** Label for pending/unknown validity */
  PENDING: 'Pend.',
  /** Label for up-to-date validity (Paz y Salvo) */
  UP_TO_DATE: 'Al día',
  /** Label for Paz y Salvo status */
  PAZ_Y_SALVO: 'Paz y Salvo',
} as const;

/**
 * Type for validity label keys
 */
export type ValidityLabelKey = keyof typeof VALIDITY_LABELS;

// ===== DEFAULT PRICES =====

/**
 * Default prices for validity types (in COP)
 * Used when actual price is not available from API
 * @example
 * ```typescript
 * import { DEFAULT_PRICES } from '@/config/validity-detail.constants';
 * 
 * const price = apiPrice ?? DEFAULT_PRICES.SOAT;
 * ```
 */
export const DEFAULT_PRICES = {
  /** Default SOAT price */
  SOAT: 125800,
} as const;

/**
 * Type for default price keys
 */
export type DefaultPriceKey = keyof typeof DEFAULT_PRICES;

// ===== VALIDITY TITLES =====

/**
 * Standard validity titles used for comparisons
 * @example
 * ```typescript
 * import { VALIDITY_TITLES } from '@/config/validity-detail.constants';
 * 
 * const isTranMunicipal = title === VALIDITY_TITLES.TRAN_MUNICIPAL;
 * ```
 */
export const VALIDITY_TITLES = {
  /** SOAT insurance */
  SOAT: 'SOAT',
  /** Technical-mechanical inspection */
  TEC_MECANICO: 'Tec. Mecánico',
  /** Departmental tax */
  IMP_DEPARTAMENTAL: 'Imp. Departamental',
  /** Municipal transit tax */
  TRAN_MUNICIPAL: 'Tran. Municipal',
} as const;

/**
 * Type for validity title keys
 */
export type ValidityTitleKey = keyof typeof VALIDITY_TITLES;

// ===== INDICATOR CONFIGURATION =====

/**
 * Maximum value for the indicator (represents 365 days)
 */
export const INDICATOR_MAX_VALUE = 365;

/**
 * Default indicator configuration for different states
 * @example
 * ```typescript
 * import { INDICATOR_DEFAULTS } from '@/config/validity-detail.constants';
 * 
 * if (status === 'no-date') {
 *   return INDICATOR_DEFAULTS.PENDING;
 * }
 * ```
 */
export const INDICATOR_DEFAULTS = {
  /** Configuration for pending/unknown state */
  PENDING: {
    value: 0,
    valueTemplate: VALIDITY_LABELS.PENDING,
    valueColor: INDICATOR_COLORS.CYAN,
    rangeColor: INDICATOR_COLORS.BACKGROUND,
  },
  /** Configuration for up-to-date state (Paz y Salvo) */
  UP_TO_DATE: {
    value: INDICATOR_MAX_VALUE,
    valueTemplate: VALIDITY_LABELS.UP_TO_DATE,
    valueColor: INDICATOR_COLORS.GREEN,
    rangeColor: INDICATOR_COLORS.GREEN,
  },
} as const;

// ===== WARNING THRESHOLDS =====

/**
 * Days threshold for showing warning state
 * @example
 * ```typescript
 * import { WARNING_THRESHOLDS } from '@/config/validity-detail.constants';
 * 
 * const showWarning = daysLeft <= WARNING_THRESHOLDS.SOAT;
 * ```
 */
export const WARNING_THRESHOLDS = {
  /** Warning threshold for SOAT (7 days) */
  SOAT: 7,
  /** Warning threshold for Tec. Mecánico (7 days) */
  TEC_MECANICO: 7,
  /** Warning threshold for Imp. Departamental (30 days) */
  IMP_DEPARTAMENTAL: 30,
  /** Warning threshold for Tran. Municipal (30 days) */
  TRAN_MUNICIPAL: 30,
  /** Default warning threshold for properties (7 days) */
  PROPERTY_DEFAULT: 7,
} as const;

// ===== VALIDITY TITLES THAT ALLOW MODIFICATION =====

/**
 * Validity titles that show the "Modificar" button
 */
export const MODIFIABLE_VALIDITY_TITLES = [
  VALIDITY_TITLES.SOAT,
  VALIDITY_TITLES.TEC_MECANICO,
] as const;

/**
 * Check if a validity title allows modification
 * @param title - The validity title to check
 * @returns true if the title allows modification
 */
export const isModifiableValidity = (title: string): boolean => {
  return MODIFIABLE_VALIDITY_TITLES.includes(title as typeof MODIFIABLE_VALIDITY_TITLES[number]);
};

// ===== ENTITY TYPES =====

/**
 * Entity type constants
 */
export const ENTITY_TYPES = {
  VEHICLE: 'vehicle',
  PROPERTY: 'property',
} as const;

/**
 * Type for entity type values
 */
export type EntityTypeValue = typeof ENTITY_TYPES[keyof typeof ENTITY_TYPES];

// ===== CART CATEGORIES =====

/**
 * Cart category mapping based on entity type
 */
export const CART_CATEGORIES = {
  vehicle: 'vehicle',
  property: 'document',
} as const;

/**
 * Get cart category from entity type
 * @param entityType - The entity type
 * @returns The cart category
 */
export const getCartCategory = (entityType: string): 'vehicle' | 'document' => {
  return entityType === ENTITY_TYPES.VEHICLE ? 'vehicle' : 'document';
};

