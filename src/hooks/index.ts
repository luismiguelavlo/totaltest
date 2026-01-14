/**
 * Barrel file para todos los hooks de la aplicación
 *
 * Permite imports limpios:
 * import { useAuth, useVehicles, useCart } from "@/hooks";
 *
 * @module hooks
 */

// ===== AUTHENTICATION HOOKS =====
export { useAuth } from './useAuth';
export { useAuthGuard } from './useAuthGuard';
export { useAuthRedirects } from './useAuthRedirects';
export { useEphemeralVehiclesCleanup } from './useEphemeralVehiclesCleanup';
export { useEmailCodeAuth } from './useEmailCodeAuth';
export { useLogout } from './useLogout';
export { useOAuthSync } from './useOAuthSync';
export { useRegisterByEmail } from './useRegisterByEmail';
export { useRegisterOAuth } from './useRegisterOAuth';
export { useRegistrationValidation } from './useRegistrationValidation';
export { useOAuthRegistration } from './useOAuthRegistration';
export { useCodeVerification } from './useCodeVerification';
export { useRegistrationErrorHandler } from './useRegistrationErrorHandler';
export { useRegistrationNavigation } from './useRegistrationNavigation';
export { useResendOtp } from './useResendOtp';
export { useResendRegisterOtp } from './useResendRegisterOtp';
export { useOAuthStateManager } from './useOAuthStateManager';

// ===== AI HOOKS =====
export { useAIAuth } from './useAIAuth';
export { useAIChat } from './useAIChat';
export { useTaxesWidget } from './useTaxesWidget';
export { useTaxesWidgets } from './useTaxesWidgets';

// ===== VEHICLE HOOKS =====
export { useVehicles } from './useVehicles';
export { useUserVehicles } from './useUserVehicles';
export { useUserVehiclesWithDebts } from './useUserVehiclesWithDebts';
export { useVehiclesByDocument } from './useVehiclesByDocument';
export { useVehicleInfoByPlate } from './useVehicleInfoByPlate';
export { useVehicleInputHandlers } from './useVehicleInputHandlers';
export { useDeleteVehicle } from './useDeleteVehicle';
export { useCreateVehiclesBulk } from './useCreateVehiclesBulk';
export { useAddSoatExpiration } from './useAddSoatExpiration';
export { useAddTechnicalInspectionExpiration } from './useAddTechnicalInspectionExpiration';
export { useProcessedVehicles } from './useProcessedVehicles';
export { useCacheChangeDetection } from './useCacheChangeDetection';

// ===== PROPERTY HOOKS =====
export { useProperties } from './useProperties';
export { useImmovables } from './useImmovables';
export { usePropertyIcons } from './usePropertyIcons';

// ===== CART & PAYMENT HOOKS =====
export { useCartActions } from './useCartActions';
export { useCartFromRedux } from './useCartFromRedux';
export { useCartValidation } from './useCartValidation';
export { useCheckout } from './useCheckout';
export { useGetToken } from './useGetToken';
export { usePaymentCalendar } from './usePaymentCalendar';
export { usePaymentNavigation } from './usePaymentNavigation';
export { useUserPayments } from './useUserPayments';
export { usePreloadValidities } from './usePreloadValidities';

// ===== CREDIT CARD HOOKS =====
export { useCreditCardForm } from './useCreditCardForm';
export { useCreditCards } from './useCreditCards';

// ===== LOCATION HOOKS =====
export { useLocation } from './useLocation';

// ===== SUPPORT HOOKS =====
export { useSupportNavigation } from './useSupportNavigation';
export { usePQRRedux } from './usePQRRedux';
export { useDeletionReasons, useDeleteAccount } from './useDeletionReasons';

// ===== VALIDITY DETAIL HOOKS =====
export { useValidityDetail } from './useValidityDetail';
export { useValidityDebtSearch } from './useValidityDebtSearch';
export { useValidityIndicator } from './useValidityIndicator';

// ===== VEHICLE PAYMENTS HOOKS =====
export { useEphemeralVehicles } from './useEphemeralVehicles';
export { useVehicleDebts } from './useVehicleDebts';
export { usePaymentSelection } from './usePaymentSelection';
export { usePlateInput } from './usePlateInput';
export { usePlateValidation } from './usePlateValidation';
export { useEphemeralVehicleForm } from './useEphemeralVehicleForm';

// ===== UTILITY HOOKS =====
export { useDesktopDetection } from './useDesktopDetection';
export { useDesktopResizeGuard } from './useDesktopResizeGuard';
export { useErrorHandler } from './useErrorHandler';
export { useSearch } from './useSearch';
export { useEntityPersistence } from './useEntityPersistence';
export { useUserProfile } from './useUserProfile';
export { useAlerts } from './useAlerts';
export { useStorage } from './useStorage';
export { useInterval } from './useInterval';

// ===== ENTITY FORM HOOKS =====
export { useEntityForm } from './useEntityForm';
export { useEntityDialogs } from './useEntityDialogs';
export { useEntityIconSelector } from './useEntityIconSelector';
export { useLocationResolver } from './useLocationResolver';
export { useEntityCache } from './useEntityCache';
export { useVehicleInfoProcessor } from './useVehicleInfoProcessor';
export { useVehicleHandler } from './useVehicleHandler';
export { usePropertyHandler } from './usePropertyHandler';
export { useEntitySubmission } from './useEntitySubmission';
export { useAddEntitySheet } from './useAddEntitySheet';