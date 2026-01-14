/**
 * Types and interfaces for ValidityDetail component and related hooks
 *
 * @module ValidityDetailTypes
 * @since 1.0.0
 */

import type { VehicleData, PropertyData, ValidityData } from './validity.types';

// ===== ENTITY TYPES =====

/**
 * Type of entity being displayed in the validity detail
 */
export type ValidityEntityType = 'vehicle' | 'property';

/**
 * Status of a validity
 */
export type ValidityStatus = 'active' | 'expired' | 'no-date' | 'warning' | 'pending';

/**
 * Lite version of vehicle header for props
 */
export interface VehicleHeaderLite {
  plate: string;
  image: string;
  type: string;
  meta?: {
    department?: string;
    city?: string;
    make?: string;
    year?: string;
    kind?: string;
    cc?: string;
  };
}

/**
 * Lite version of property header for props
 */
export interface PropertyHeaderLite {
  propertyName: string;
  meta?: {
    department?: string;
    city?: string;
    address?: string;
    immovableType?: string;
  };
}

// ===== COMPONENT PROPS =====

/**
 * Props for the main ValidityDetail component
 */
export interface ValidityDetailProps {
  /** Title of the validity (e.g., "SOAT", "Tran. Municipal") */
  title: string;
  /** Type of entity: 'vehicle' or 'property' */
  entity?: ValidityEntityType;
  /** Vehicle header data (when entity is 'vehicle') */
  vehicleHeader?: VehicleHeaderLite;
  /** Property header data (when entity is 'property') */
  propertyHeader?: PropertyHeaderLite;
  /** Validity date in YYYY-MM-DD format */
  validityDate?: string | null;
}

/**
 * Props for ValidityDetailHeader component
 */
export interface ValidityDetailHeaderProps {
  entity: ValidityEntityType;
  vehicleData: VehicleData | null;
  propertyData: PropertyData | null;
  vehicleHeader?: VehicleHeaderLite;
  propertyHeader?: PropertyHeaderLite;
  entityId: string;
}

/**
 * Props for ValidityDetailContent component
 */
export interface ValidityDetailContentProps {
  title: string;
  displayDate: string;
  status: ValidityStatus;
  entity: ValidityEntityType;
  indicatorProps: IndicatorConfig;
  rightIcon: 'exclamation' | 'check' | null;
  amount: number | null;
  hasDebtsFromAPI: boolean;
  daysLeft: number | null;
}

/**
 * Props for ValidityDetailFooter component
 */
export interface ValidityDetailFooterProps {
  entity: ValidityEntityType;
  title: string;
  isTranMunicipal: boolean;
  hasDebtsFromAPI: boolean;
  validityDataForActions: ValidityDataForActions | null;
  cartItemId: string;
  totalDebtAmount: number | null;
  defaultPrice: number;
  entityId: string;
  validityId: string;
  actualValidityDate?: string;
  onModifyClick: () => void;
  showModifyButton: boolean;
}

/**
 * Props for ValidityDetailSkeleton component
 */
export interface ValidityDetailSkeletonProps {
  /** Optional custom class name */
  className?: string;
}

// ===== INDICATOR TYPES =====

/**
 * Configuration for the validity indicator component
 */
export interface IndicatorConfig {
  /** Numeric value (0-365) */
  value: number;
  /** Template string to display (e.g., "15 d", "Pend.", "Al día") */
  valueTemplate: string;
  /** Color of the value text */
  valueColor: string;
  /** Color of the range/progress bar */
  rangeColor: string;
}

// ===== DEBT SEARCH TYPES =====

/**
 * State for debt search operations
 */
export interface DebtSearchState {
  /** Whether a search is currently in progress */
  isLoading: boolean;
  /** Whether search has been performed */
  hasSearched: boolean;
  /** Error message if search failed */
  error: string | null;
}

/**
 * Result of a debt search operation
 */
export interface DebtSearchResult {
  /** Total amount of debts */
  totalAmount: number;
  /** Whether there are pending debts */
  hasDebts: boolean;
  /** Years with pending debts */
  debtYears?: number[];
}

/**
 * Validity data state (from API or cache)
 */
export interface ValidityDataState {
  totalAmount: number;
  hasDebts: boolean;
}

// ===== VALIDITY DATA FOR ACTIONS =====

/**
 * Department information for payment actions
 */
export interface DepartmentInfo {
  idParametro: number;
  id_client_sci: number;
  name: string;
}

/**
 * Municipal information data structure
 */
export interface MunicipalInformationData {
  validity: string | number;
  liquidationNumber: number;
  invoiceCode: string;
  totalTransit: number;
  totalConsortium: number;
  transitSystem: number;
  plate: string;
  registrationMunicipality: string;
  observation: string;
}

/**
 * Validities data structure containing departmental and municipal info
 */
export interface ValiditiesData {
  departmentalInformation?: Array<{
    validity?: string | number;
    total?: number;
    balanceToPay?: number;
  }>;
  municipalInformation?: MunicipalInformationData[];
}

/**
 * Data needed for payment actions
 */
export interface ValidityDataForActions {
  validities: ValiditiesData | null;
  deptInfo: DepartmentInfo | null;
  plate: string | null;
  department: string | null;
}

/**
 * Reference data stored in useRef for validity actions
 */
export interface ValidityDataRef {
  validities: ValiditiesData | null;
  deptInfo: DepartmentInfo | null;
  plate: string | null;
  department: string | null;
}

// ===== CART ITEM TYPES =====

/**
 * Cart item for validity payment
 */
export interface ValidityCartItem {
  id: string;
  name: string;
  price: number;
  category: 'vehicle' | 'document';
  entityType: ValidityEntityType;
  entityId: string;
  validityId: string;
  date: string | null;
  municipalInformation?: MunicipalInformationData[];
  idParametro?: number;
  idCliente?: number;
  department?: string;
  plate?: string;
}

// ===== HOOK RETURN TYPES =====

/**
 * Return type for useValidityIndicator hook
 */
export interface UseValidityIndicatorReturn {
  indicatorProps: IndicatorConfig;
  status: ValidityStatus;
  daysLeft: number | null;
  isPazYSalvo: boolean;
}

/**
 * Return type for useValidityDebtSearch hook
 */
export interface UseValidityDebtSearchReturn {
  /** Current validity data state */
  validityData: ValidityDataState | null;
  /** Whether search is in progress */
  isLoading: boolean;
  /** Whether there are debts from API */
  hasDebtsFromAPI: boolean;
  /** Total debt amount */
  totalDebtAmount: number | null;
  /** Validity years from API */
  validityYears: string[] | null;
  /** Data needed for payment actions */
  validityDataForActions: ValidityDataForActions | null;
  /** Formatted display date */
  displayDate: string;
}

/**
 * Return type for useValidityDetail hook
 */
export interface UseValidityDetailReturn {
  // Entity data
  entity: ValidityEntityType;
  entityId: string;
  validityId: string;
  cartItemId: string;
  actualValidityDate: string | undefined;
  
  // Real entity data
  realEntity: VehicleData | PropertyData | undefined;
  realValidity: ValidityData | undefined;
  actualVehicleData: VehicleData | null;
  actualPropertyData: PropertyData | null;
  
  // Status and indicator
  status: ValidityStatus;
  daysLeft: number | null;
  indicatorProps: IndicatorConfig;
  isPazYSalvo: boolean;
  
  // Debt data
  validityData: ValidityDataState | null;
  isLoadingValiditySearch: boolean;
  hasDebtsFromAPI: boolean;
  totalDebtAmount: number | null;
  validityYears: string[] | null;
  validityDataForActions: ValidityDataForActions | null;
  displayDate: string;
  
  // UI state
  showExclamation: boolean;
  showCheck: boolean;
  isPaid: boolean;
  isUpToDate: boolean;
  defaultPrice: number;
  
  // Computed flags
  isTranMunicipal: boolean;
  isImpDepartamental: boolean;
  showModifyButton: boolean;
  
  // Modal state
  openSheet: boolean;
  setOpenSheet: (open: boolean) => void;
  
  // Actions
  handleValidityDateConfirm: (isoDate?: string) => Promise<void>;
  
  // Helper functions
  getRightIcon: () => 'exclamation' | 'check' | null;
  getAmount: () => number | null;
}

// ===== API CALL PARAMS =====

/**
 * Parameters for transit debt API call
 */
export interface TransitDebtApiParams {
  plate: string;
  department: string;
  municipio: string;
  idParametro: number;
  idClient: string;
}

/**
 * Extended department info with IUVA client ID
 */
export interface DepartmentInfoExtended extends DepartmentInfo {
  id_client_iuva: number;
}

