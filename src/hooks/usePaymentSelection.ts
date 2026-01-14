'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addItem, selectCartItems, MunicipalInformationData } from '@/store/cart/cartSlice';
import { useToast } from '@/contexts/ToastProvider';
import { ValidityCacheEntry } from '@/utils/validityCache';
import { PayItemInput } from '@/app/(portal)/general/components/PayActions';
import { getCachedValidityEntry as getCachedValidityEntryUtil } from '@/helpers/vehiclePayments.utils';

// ============================================================================
// TYPES
// ============================================================================

interface VehicleForPayment {
  id: string;
  plate: string;
  meta?: {
    department?: string;
    city?: string;
    make?: string;
    year?: string;
    kind?: string;
    cc?: string;
  };
  validities?: Array<{
    id: string;
    title: string;
    date?: string;
    price?: number;
  }>;
}

interface UsePaymentSelectionOptions {
  payableVehicles: VehicleForPayment[];
  ephemeralDebts: Map<string, ValidityCacheEntry>;
}

interface UsePaymentSelectionReturn {
  selected: Record<string, boolean>;
  setSelected: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  toggleSelect: (id: string) => void;
  selectedItems: PayItemInput[];
  existsInCart: (id: string) => boolean;
  handleAddToCart: () => void;
}

// ============================================================================
// HELPERS
// ============================================================================

const getCachedValidityEntry = (
  plate?: string,
  department?: string,
  title?: string,
  ephemeralDebts?: Map<string, ValidityCacheEntry>,
  isEphemeral?: boolean
): ValidityCacheEntry | null => {
  return getCachedValidityEntryUtil(plate, department, title, {
    ephemeralDebts,
    isEphemeral,
  });
};

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook para manejar la selección de pagos de vehículos.
 */
export const usePaymentSelection = ({
  payableVehicles,
  ephemeralDebts,
}: UsePaymentSelectionOptions): UsePaymentSelectionReturn => {
  const dispatch = useDispatch();
  const { show } = useToast();
  const cartItems = useSelector(selectCartItems);

  const [selected, setSelected] = useState<Record<string, boolean>>({});

  // ✨ Ref para rastrear si ya se hizo la preselección inicial
  // Esto evita que se sobrescriban selecciones manuales del usuario
  const hasAutoSelectedRef = useRef<Set<string>>(new Set());

  // ✨ Ref para rastrear si ya se restauraron las selecciones del carrito
  // Esto evita loops al restaurar selecciones cuando se regresa del carrito
  const hasRestoredFromCartRef = useRef<Set<string>>(new Set());

  // ✨ Ref para rastrear si ya se restauró la selección desde sessionStorage
  // Esto evita que se ejecute la preselección automática después de restaurar
  const hasRestoredFromStorageRef = useRef<boolean>(false);

  // ✨ Limpiar refs de restauración cuando cambian los items del carrito
  // Esto permite restaurar selecciones correctamente al regresar del carrito
  const prevCartItemsRef = useRef<string[]>([]);
  useEffect(() => {
    const currentCartItemIds = cartItems.map((it) => it.id);
    const prevCartItemIds = prevCartItemsRef.current;

    const cartItemsChanged =
      currentCartItemIds.length !== prevCartItemIds.length ||
      !currentCartItemIds.every((id) => prevCartItemIds.includes(id));

    // Si cambian los items del carrito, limpiar los refs de restauración
    // para permitir que se restauren las selecciones correctamente
    if (cartItemsChanged) {
      // Limpiar solo los IDs que ya no están en el carrito
      const removedItemIds = prevCartItemIds.filter((id) => !currentCartItemIds.includes(id));
      removedItemIds.forEach((id) => {
        hasRestoredFromCartRef.current.delete(id);
      });

      // Si el carrito se llenó (de vacío a con items), resetear el flag de restauración desde storage
      // Esto permite que se pueda restaurar de nuevo cuando se vacíe el carrito
      if (prevCartItemIds.length === 0 && currentCartItemIds.length > 0) {
        hasRestoredFromStorageRef.current = false;
      }
    }

    prevCartItemsRef.current = currentCartItemIds;
  }, [cartItems]);

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const nextValue = !prev[id];
      return { ...prev, [id]: nextValue };
    });
  }, []);

  const existsInCart = useCallback(
    (id: string) => {
      return !!cartItems?.some((it) => it.id === id);
    },
    [cartItems]
  );

  // ✨ Preseleccionar automáticamente cards con deudas
  // ✅ CORREGIDO: Ahora preselecciona todo (incluyendo items en el carrito)
  // - Al entrar por primera vez: preselecciona todos los items con deudas
  // - Al regresar del carrito: restaura selección guardada en sessionStorage
  useEffect(() => {
    // ✨ Intentar restaurar selección guardada desde sessionStorage (si existe)
    // Esto ocurre cuando el usuario retrocede desde payment-method
    // IMPORTANTE: Solo restaurar si el carrito está vacío (indica que se retrocedió desde payment-method)
    let savedSelection: Record<string, boolean> | null = null;
    const shouldRestoreFromStorage = cartItems.length === 0; // Solo restaurar si el carrito está vacío

    if (shouldRestoreFromStorage && globalThis.window !== undefined) {
      try {
        const saved = sessionStorage.getItem('vehiclePayments_selection');
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, boolean> | null;
          if (parsed && typeof parsed === 'object') {
            savedSelection = parsed;
            // Limpiar sessionStorage SOLO cuando realmente se va a restaurar (carrito vacío)
            sessionStorage.removeItem('vehiclePayments_selection');
          }
        }
      } catch (error) {
        console.warn('⚠️ [usePaymentSelection.useEffect] Error al leer selección guardada:', error);
      }
    }

    // Si hay selección guardada Y el carrito está vacío, restaurarla y no hacer preselección automática
    if (savedSelection !== null && shouldRestoreFromStorage && !hasRestoredFromStorageRef.current) {
      const selectionToRestore = savedSelection;
      setSelected(selectionToRestore);
      // Marcar como restaurados desde el carrito para evitar loops
      Object.keys(selectionToRestore).forEach((id) => {
        if (selectionToRestore[id]) {
          hasRestoredFromCartRef.current.add(id);
        }
      });
      // Marcar que ya se restauró desde sessionStorage para evitar preselección automática
      hasRestoredFromStorageRef.current = true;
      return; // Salir temprano, no hacer preselección automática
    }

    // Si ya se restauró desde sessionStorage, no hacer preselección automática
    if (hasRestoredFromStorageRef.current) {
      return;
    }

    const newSelected: Record<string, boolean> = {};
    const newlyAutoSelected = new Set<string>();
    const newlyRestoredFromCart = new Set<string>();

    // Helper: Construir ID del payment item
    const buildPaymentItemId = (
      veh: VehicleForPayment,
      tranMunicipalValidity: { id: string },
      isEphemeral: boolean
    ): string => {
      return isEphemeral
        ? `vehicle:ephemeral:${veh.plate?.toUpperCase()}:${veh.meta?.department}:Tran. Municipal`
        : `vehicle:${veh.id}:${tranMunicipalValidity.id}`;
    };

    // Helper: Verificar si debe preseleccionarse un item
    const shouldPreselectItem = (
      id: string,
      isInCart: boolean,
      wasAutoSelected: boolean,
      wasRestoredFromCart: boolean
    ): { shouldSelect: boolean; isRestored: boolean } => {
      // Si está en el carrito → preseleccionar (restaurar selección al regresar)
      if (isInCart && !wasRestoredFromCart) {
        return { shouldSelect: true, isRestored: true };
      }

      // Si NO está en el carrito y NO fue preseleccionado antes → preseleccionar (primera vez)
      if (!isInCart && !wasAutoSelected) {
        return { shouldSelect: true, isRestored: false };
      }

      return { shouldSelect: false, isRestored: false };
    };

    // Helper: Procesar un vehículo individual
    const processVehicle = (veh: VehicleForPayment): void => {
      const isEphemeral = veh.id?.startsWith('ephemeral-');
      const hasTranMunicipal = (veh.validities ?? []).some((v) => v.title === 'Tran. Municipal');

      // Solo procesar vehículos con "Tran. Municipal"
      if (!hasTranMunicipal) return;

      // Obtener entrada de cache para verificar deudas
      const cachedValidityEntry = getCachedValidityEntry(
        veh.plate,
        veh.meta?.department,
        'Tran. Municipal',
        ephemeralDebts,
        isEphemeral
      );

      // Solo preseleccionar si tiene deudas y precio > 0
      const hasDebts = cachedValidityEntry?.hasDebts ?? false;
      const price = cachedValidityEntry?.totalAmount ?? 0;

      if (!hasDebts || price <= 0) return;

      // Buscar la validez "Tran. Municipal" para obtener su ID
      const tranMunicipalValidity = (veh.validities ?? []).find((v) => v.title === 'Tran. Municipal');
      if (!tranMunicipalValidity) return;

      // Construir ID del payment item
      const id = buildPaymentItemId(veh, tranMunicipalValidity, isEphemeral);

      const isInCart = existsInCart(id);
      const wasAutoSelected = hasAutoSelectedRef.current.has(id);
      const wasRestoredFromCart = hasRestoredFromCartRef.current.has(id);

      // Verificar si debe preseleccionarse
      const { shouldSelect, isRestored } = shouldPreselectItem(id, isInCart, wasAutoSelected, wasRestoredFromCart);

      if (shouldSelect) {
        newSelected[id] = true;
        if (isRestored) {
          newlyRestoredFromCart.add(id);
        } else {
          newlyAutoSelected.add(id);
        }
      }
    };

    payableVehicles.forEach(processVehicle);

    // Actualizar estado solo si hay nuevos items para preseleccionar
    if (Object.keys(newSelected).length > 0) {
      setSelected((prev) => {
        // Solo agregar nuevas preselecciones, no sobrescribir selecciones existentes del usuario
        const updated = { ...prev };
        let hasNewSelections = false;

        Object.keys(newSelected).forEach((id) => {
          // Solo agregar si no está ya seleccionado (respeta selecciones manuales del usuario)
          if (!prev[id]) {
            updated[id] = newSelected[id];
            hasNewSelections = true;
          }
        });

        // Solo retornar nuevo objeto si hay cambios
        return hasNewSelections ? updated : prev;
      });

      // Marcar como preseleccionados automáticamente
      newlyAutoSelected.forEach((id) => {
        hasAutoSelectedRef.current.add(id);
      });

      // Marcar como restaurados desde el carrito
      newlyRestoredFromCart.forEach((id) => {
        hasRestoredFromCartRef.current.add(id);
      });
    }
  }, [payableVehicles, ephemeralDebts, existsInCart, cartItems]);

  // Helper: Mapear información municipal a MunicipalInformationData
  const mapMunicipalInfoToData = useCallback((info: any): MunicipalInformationData => {
    const mapped: MunicipalInformationData = {
      validity: info.validity,
      liquidationNumber: info.liquidationNumber,
      invoiceCode: info.invoiceCode,
      totalTransit: info.totalTransit,
      totalConsortium: info.totalConsortium,
      transitSystem: info.transitSystem,
      plate: info.plate,
      registrationMunicipality: info.registrationMunicipality,
      observation: info.observation,
      // ✨ Preservar dispersiones originales de la API si están disponibles
      dispersion: info.dispersion && Array.isArray(info.dispersion) ? info.dispersion : undefined,
    };

    return mapped;
  }, []);

  // Helper: Calcular total de información municipal
  const calculateMunicipalTotal = useCallback((info: any): number => {
    return (info.totalTransit ?? 0) + (info.totalConsortium ?? 0) + (info.transitSystem ?? 0);
  }, []);

  // Helper: Procesar información municipal según si hay deudas
  const processMunicipalInformation = useCallback(
    (allMunicipalInfo: any[], hasDebts: boolean): MunicipalInformationData[] => {
      if (!hasDebts) {
        return allMunicipalInfo.map(mapMunicipalInfoToData);
      }

      // Filtrar solo las que tienen total > 0
      const filtered = allMunicipalInfo.filter((info) => calculateMunicipalTotal(info) > 0).map(mapMunicipalInfoToData);

      // Si hay deudas pero no se encontraron items con total > 0, usar todos
      if (hasDebts && filtered.length === 0) {
        return allMunicipalInfo.map(mapMunicipalInfoToData);
      }

      return filtered;
    },
    [mapMunicipalInfoToData, calculateMunicipalTotal]
  );

  // Helper: Construir item de pago para una validez
  const buildPaymentItem = useCallback(
    (
      veh: VehicleForPayment,
      v: { id: string; title: string; date?: string; price?: number },
      id: string,
      cachedValidityEntry: ValidityCacheEntry | null
    ): PayItemInput => {
      const price = cachedValidityEntry?.totalAmount ?? v?.price ?? 0;
      const hasDebts = cachedValidityEntry?.hasDebts ?? false;
      const allMunicipalInfo = cachedValidityEntry?.validities?.municipalInformation ?? [];
      const municipalInformation = processMunicipalInformation(allMunicipalInfo, hasDebts);
      const deptInfo = cachedValidityEntry?.deptInfo;

      return {
        id,
        name: v.title,
        price,
        category: 'vehicle',
        entityType: 'vehicle',
        entityId: veh.id,
        validityId: v.id,
        date: v.date,
        municipalInformation,
        idParametro: deptInfo?.idParametro,
        idCliente: deptInfo?.id_client_sci,
        department: cachedValidityEntry?.department ?? veh?.meta?.department,
        plate: cachedValidityEntry?.plate ?? veh?.plate,
        municipality: veh?.meta?.city ?? '',
        make: veh?.meta?.make ?? '',
        model: veh?.meta?.year ?? '',
        type: veh?.meta?.kind ?? '',
        displacement: veh?.meta?.cc ?? '',
      };
    },
    [processMunicipalInformation]
  );

  // Helper: Procesar una validez de un vehículo
  const processVehicleValidity = useCallback(
    (
      veh: VehicleForPayment,
      v: { id: string; title: string; date?: string; price?: number },
      items: PayItemInput[]
    ) => {
      const isEphemeral = veh.id?.startsWith('ephemeral-');
      const isTranMunicipal = v.title === 'Tran. Municipal';
      const id =
        isEphemeral && isTranMunicipal
          ? `vehicle:ephemeral:${veh.plate?.toUpperCase()}:${veh.meta?.department}:${v.title}`
          : `vehicle:${veh.id}:${v.id}`;

      if (v.title !== 'Tran. Municipal' || !selected[id]) {
        return;
      }

      const cachedValidityEntry = getCachedValidityEntry(
        veh?.plate,
        veh?.meta?.department,
        v.title,
        ephemeralDebts,
        isEphemeral
      );

      const paymentItem = buildPaymentItem(veh, v, id, cachedValidityEntry);
      items.push(paymentItem);
    },
    [selected, ephemeralDebts, buildPaymentItem]
  );

  // Helper: Procesar todas las valideces de un vehículo
  const processVehicleValidities = useCallback(
    (veh: VehicleForPayment, items: PayItemInput[]) => {
      (veh.validities ?? []).forEach((v) => {
        processVehicleValidity(veh, v, items);
      });
    },
    [processVehicleValidity]
  );

  // Calcular items seleccionados
  const selectedItems: PayItemInput[] = useMemo(() => {
    const items: PayItemInput[] = [];

    payableVehicles.forEach((veh) => {
      processVehicleValidities(veh, items);
    });

    return items;
  }, [payableVehicles, processVehicleValidities, selected]);

  const handleAddToCart = useCallback(() => {
    if (selectedItems.length === 0) {
      show({
        severity: 'warn',
        summary: 'Sin selección',
        detail: 'Selecciona al menos un item para agregar al carrito',
        life: 4000,
      });
      return;
    }

    let addedCount = 0;
    let skippedCount = 0;

    selectedItems.forEach((item) => {
      if (!existsInCart(item.id)) {
        dispatch(
          addItem({
            id: item.id,
            name: item.name,
            price: item.price,
            category: item.category,
            entityType: item.entityType,
            entityId: item.entityId,
            validityId: item.validityId,
            date: item.date,
            municipalInformation: item.municipalInformation,
            idParametro: item.idParametro,
            idCliente: item.idCliente,
            department: item.department,
            plate: item.plate,
            municipality: item.municipality,
            make: item.make,
            model: item.model,
            type: item.type,
            displacement: item.displacement,
          })
        );
        addedCount++;
      } else {
        skippedCount++;
      }
    });

    // Limpiar selección
    setSelected({});

    if (addedCount > 0) {
      show({
        severity: 'success',
        summary: 'Agregado al carrito',
        detail: `${addedCount} item(s) agregado(s) al carrito`,
        life: 3000,
      });
    }

    if (skippedCount > 0) {
      show({
        severity: 'info',
        summary: 'Items duplicados',
        detail: `${skippedCount} item(s) ya estaban en el carrito`,
        life: 3000,
      });
    }
  }, [selectedItems, existsInCart, dispatch, show]);

  return {
    selected,
    setSelected,
    toggleSelect,
    selectedItems,
    existsInCart,
    handleAddToCart,
  };
};
