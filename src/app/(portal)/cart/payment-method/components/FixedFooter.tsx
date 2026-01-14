"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import styles from "../page.module.scss";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { 
  selectCartItems, 
  type CartItemSummary,
  MunicipalInformationData,
  updateItemPrice
} from "@/store/cart/cartSlice";
import { useCheckout, useGetToken, useVehicles } from "@/hooks";
import { getUserProfileUseCase } from "@/core/use-cases/auth/get-user-profile.use-case";
import { totalBackendFetcher } from "@/config/total_backend.adapter";
import { buildPaymentDataSCI } from "@/utils/payment-helpers";
import { getCachedValidity, buildValidityCacheKey, setCachedValidity } from "@/utils/validityCache";
import { searchTransitDebtAction } from "@/actions/transit/search-transit-debt.action";
import { mapTransitDebtToMunicipalInformation } from "@/utils/transit-debt.mapper";
import { getDepartamentalInformation } from "@/helpers/departamental-information";

interface FixedFooterProps {
  onPay?: () => void;
  billingEmail?: string;
  acceptTerms?: boolean;
}

export const FixedFooter: React.FC<FixedFooterProps> = ({ 
  onPay, 
  billingEmail = "",
  acceptTerms = false
}) => {
  const searchParams = useSearchParams();
  const items = useSelector(selectCartItems);
  const selectedPaymentMethod = useSelector((state: RootState) => state.cartSummary.selectedPaymentMethod);
  const { generateCheckout, isLoading } = useCheckout();
  const { getToken } = useGetToken();
  const [isProcessing, setIsProcessing] = useState(false);
  const dispatch = useDispatch();
  const { vehicles } = useVehicles();
  
  // ✨ Detectar modo invitado
  const isGuestMode = searchParams.get('mode') === 'guest';
  
  // ✨ Validaciones para modo invitado
  const isGuestModeInvalid = isGuestMode && (
    billingEmail.trim() === '' || 
    acceptTerms === false
  );

  // ===== FUNCIONES AUXILIARES =====

  /**
   * Verifica si hay items de "Tran. Municipal" con datos completos
   */
  const hasTranMunicipalWithCompleteData = (itemsToCheck: CartItemSummary[]): boolean => {
    return itemsToCheck.some(
      (item) =>
        item.name === "Tran. Municipal" &&
        item.municipalInformation &&
        item.municipalInformation.length > 0 &&
        item.idParametro &&
        item.idCliente
    );
  };

  /**
   * Obtiene el perfil del usuario (modo invitado o normal)
   */
  const getUserProfile = async () => {
    if (isGuestMode) {
      return {
        id: "",
        email: "",
        fullName: "",
        phoneNumber: "",
        department: "",
        documentType: "CC" as const,
        documentNumber: "",
      };
    }
    return await getUserProfileUseCase(totalBackendFetcher);
  };

  /**
   * Obtiene el código del banco desde el método de pago seleccionado
   */
  const getBankCode = (): string => {
    if (selectedPaymentMethod?.id === "pse") {
      return "PSE";
    }
    return selectedPaymentMethod?.id ?? "PSE";
  };

  /**
   * Valida que la URL de checkout sea válida
   */
  const validateCheckoutUrl = (checkoutUrl: unknown): void => {
    if (!checkoutUrl || typeof checkoutUrl !== "string" || checkoutUrl.trim() === "") {
      throw new Error("No se recibió una URL de checkout válida");
    }
  };

  /**
   * Obtiene el municipio correcto desde los datos del vehículo o usa un mapeo por defecto
   */
  const getMunicipalityForPlate = (plate: string, department: string, itemMunicipality?: string): string => {
    // 1. Intentar desde el item del carrito
    if (itemMunicipality?.trim()) {
      return itemMunicipality.trim();
    }

    // 2. Intentar desde los datos del vehículo en Redux
    const vehicle = vehicles.find(v => v.plate?.toUpperCase() === plate.toUpperCase());
    if (vehicle?.meta?.city?.trim()) {
      return vehicle.meta.city.trim();
    }

    // 3. Mapeo por defecto de departamento a municipio principal
    const departmentToMunicipality: Record<string, string> = {
      'santander': 'Bucaramanga',
      'guajira': 'Riohacha',
      'cundinamarca': 'Bogotá',
      'antioquia': 'Medellín',
      'valle del cauca': 'Cali',
      'atlantico': 'Barranquilla',
    };

    const deptLower = department.toLowerCase().trim();
    return departmentToMunicipality[deptLower] ?? 'Bucaramanga';
  };

  /**
   * Consulta la API directamente para obtener municipalInformation
   */
  const fetchMunicipalInformationFromAPI = async (
    plate: string,
    department: string,
    itemMunicipality?: string
  ): Promise<MunicipalInformationData[] | null> => {
    try {
      const municipality = getMunicipalityForPlate(plate, department, itemMunicipality);
      
      const result = await searchTransitDebtAction({
        plate: plate,
        municipio: municipality,
      });

      if (!result.success || !result.data) {
        return null;
      }

      const transitDebt = result.data;
      const municipalInformation = mapTransitDebtToMunicipalInformation(transitDebt);
      
      // Actualizar el cache con los datos obtenidos
      const cacheKey = buildValidityCacheKey({
        plate,
        department,
        title: 'Tran. Municipal',
      });

      if (cacheKey && municipalInformation.length > 0) {
        const deptInfo = getDepartamentalInformation(department.toLowerCase());
        if (deptInfo) {
          const totalAmount = transitDebt.totalAmount ?? 0;
          const hasDebts = (transitDebt.totalDebts ?? 0) > 0 || totalAmount > 0;
          
          const debtYears = municipalInformation
            .map((m) => {
              const year = Number.parseInt(m.validity.toString(), 10);
              return Number.isNaN(year) ? null : year;
            })
            .filter((year): year is number => year !== null && year > 1900 && year < 2100)
            .sort((a, b) => b - a);

          const cacheEntry = {
            validities: {
              departmentalInformation: [],
              municipalInformation,
            },
            deptInfo,
            plate,
            department,
            totalAmount,
            hasDebts,
            cachedAt: Date.now(),
            debtYears: debtYears.length > 0 ? debtYears : undefined,
          };

          setCachedValidity(cacheKey, cacheEntry);
        }
      }

      return municipalInformation;
    } catch {
      // Error silenciado - retornar null para que el flujo continúe
      // En producción, esto debería ser manejado por un servicio de logging
      // El error se captura intencionalmente para evitar que rompa el flujo de pago
      return null;
    }
  };

  /**
   * Enriquece un item con datos del cache
   */
  const enrichItemFromCache = (
    item: CartItemSummary,
    cachedEntry: ReturnType<typeof getCachedValidity>
  ): CartItemSummary | null => {
    if (!cachedEntry?.validities?.municipalInformation || cachedEntry.validities.municipalInformation.length === 0) {
      return null;
    }

    const enrichedItem = {
      ...item,
      municipalInformation: cachedEntry.validities.municipalInformation,
    };
    
    if (cachedEntry.totalAmount !== undefined && cachedEntry.totalAmount !== item.price) {
      dispatch(updateItemPrice({ id: item.id, price: cachedEntry.totalAmount }));
      enrichedItem.price = cachedEntry.totalAmount;
    }
    
    return enrichedItem;
  };

  /**
   * Enriquece un item con datos de la API
   */
  const enrichItemFromAPI = async (
    item: CartItemSummary,
    municipalInformation: MunicipalInformationData[]
  ): Promise<CartItemSummary> => {
    const enrichedItem = {
      ...item,
      municipalInformation,
    };
    
    const newTotalAmount = municipalInformation.reduce((sum, m) => {
      return sum + (m.totalTransit ?? 0) + (m.transitSystem ?? 0) + (m.totalConsortium ?? 0);
    }, 0);
    
    if (newTotalAmount > 0 && newTotalAmount !== item.price) {
      dispatch(updateItemPrice({ id: item.id, price: newTotalAmount }));
      enrichedItem.price = newTotalAmount;
    }
    
    return enrichedItem;
  };

  /**
   * Intenta recuperar municipalInformation desde el cache si está vacío
   * Si el cache no tiene datos, consulta la API directamente
   */
  const enrichItemWithCacheData = async (item: CartItemSummary): Promise<CartItemSummary> => {
    // Si ya tiene municipalInformation con datos, no hacer nada
    if (item.municipalInformation && item.municipalInformation.length > 0) {
      return item;
    }

    // Si no es Tran. Municipal o no tiene placa/departamento, retornar sin cambios
    if (item.name !== "Tran. Municipal" || !item.plate || !item.department) {
      return item;
    }

    const cacheKey = buildValidityCacheKey({
      plate: item.plate,
      department: item.department,
      title: 'Tran. Municipal',
    });

    if (!cacheKey) {
      return item;
    }

    const cachedEntry = getCachedValidity(cacheKey);
    
    // Intentar enriquecer desde cache
    const enrichedFromCache = enrichItemFromCache(item, cachedEntry);
    if (enrichedFromCache) {
      return enrichedFromCache;
    }
    
    // Si el cache no tiene municipalInformation pero tiene deudas, consultar API
    if (cachedEntry?.hasDebts && item.price > 0) {
      const municipalInformation = await fetchMunicipalInformationFromAPI(
        item.plate,
        item.department,
        item.municipality
      );
      
      if (municipalInformation && municipalInformation.length > 0) {
        return await enrichItemFromAPI(item, municipalInformation);
      }
    }

    return item;
  };

  /**
   * Guarda información de placas pagadas en sessionStorage
   */
  const savePaidVehicles = (enrichedItems: CartItemSummary[]): void => {
    const paidVehicles = enrichedItems
      .filter(item => item.name === "Tran. Municipal" && item.plate && item.department)
      .map(item => ({
        plate: item.plate ?? '',
        department: item.department ?? '',
        municipality: item.municipality,
      }));

    if (paidVehicles.length === 0) {
      return;
    }

    try {
      sessionStorage.setItem('paidVehicles', JSON.stringify(paidVehicles));
    } catch {
      // Ignorar errores de sessionStorage (puede fallar en modo incógnito o sin permisos)
      // Error silenciado - no es crítico para el flujo de pago
    }
  };

  /**
   * Construye los datos de pago y genera el checkout
   */
  const buildAndProcessCheckout = async (enrichedItems: CartItemSummary[]): Promise<void> => {
    const userProfile = await getUserProfile();
    const codigoBanco = getBankCode();
    const enrichedTotal = enrichedItems.reduce((acc, it) => acc + (it.price ?? 0), 0);
    
    const paymentData = buildPaymentDataSCI(
      enrichedItems,
      userProfile,
      enrichedTotal,
      codigoBanco,
      isGuestMode,
      billingEmail
    );

    if (!paymentData) {
      throw new Error("No se pudo construir los datos de pago. Asegúrate de tener items de Tran. Municipal en el carrito.");
    }

    const token = await getToken();
    const checkoutUrl = await generateCheckout(paymentData, token);
    
    validateCheckoutUrl(checkoutUrl);
    globalThis.location.href = checkoutUrl;
  };

  /**
   * Procesa el checkout de Tran. Municipal
   */
  const processTranMunicipalCheckout = async (): Promise<void> => {
    try {
      // ✨ Enriquecer items con datos del cache si municipalInformation está vacío
      const enrichedItemsPromises = items.map(item => enrichItemWithCacheData(item));
      const enrichedItems = await Promise.all(enrichedItemsPromises);
      
      // ✨ Guardar información de placas pagadas antes de ir al checkout
      savePaidVehicles(enrichedItems);

      // Construir y procesar checkout
      await buildAndProcessCheckout(enrichedItems);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Ocurrió un error al procesar el pago. Por favor, intenta nuevamente.";
      alert(errorMessage);
      throw error; // Re-lanzar para que handlePay pueda manejarlo
    }
  };

  const handlePay = async (): Promise<void> => {
    if (items.length === 0 || isProcessing || isLoading) {
      return;
    }

    // ✨ Bloquear el botón inmediatamente al hacer clic
    setIsProcessing(true);

    try {
      // ✨ NO limpiar cache aquí - necesitamos los datos para enriquecer items
      // clearValidityCache(); // COMENTADO: Necesitamos el cache para enriquecer items
      
      // ✨ Enriquecer items con datos del cache o API antes de validar
      const enrichedItems = await Promise.all(
        items.map(item => enrichItemWithCacheData(item))
      );
      
      // Validar con items enriquecidos
      const hasCompleteData = hasTranMunicipalWithCompleteData(enrichedItems);
      
      if (hasCompleteData) {
        await processTranMunicipalCheckout();
        // Si processTranMunicipalCheckout tiene éxito, redirige con window.location.href
        // por lo que el código después no se ejecutará (la página cambió)
        // No desbloqueamos aquí porque la redirección está ocurriendo
        return;
      } else if (onPay) {
        onPay();
        // Si onPay redirige, el código después no se ejecutará
        // Si no redirige, desbloqueamos en el finally
      }
    } catch (error: unknown) {
      // El error ya fue manejado en processTranMunicipalCheckout
      // Desbloquear el botón para permitir reintentar
      setIsProcessing(false);
      // Re-lanzar el error para que pueda ser manejado por el error boundary si es necesario
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Ocurrió un error desconocido al procesar el pago");
    }
    
    // ✨ Desbloquear el botón solo si no hubo redirección
    // (si onPay no redirige o si no se ejecutó processTranMunicipalCheckout)
    setIsProcessing(false);
  };

  return (
    <div className={styles.fixedFooter}>
      <button 
        className="p-button p-button-primary"
        onClick={handlePay}
        disabled={isProcessing === true || isLoading === true || items.length === 0 || isGuestModeInvalid === true}
      >
        <span>
          {(isProcessing === true || isLoading === true) ? "Procesando..." : "Realizar pago"}
        </span>
      </button>
    </div>
  );
};



