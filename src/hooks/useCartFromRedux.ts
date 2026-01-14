import { useMemo, useState, useCallback, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectCartItems, updateItemPrice } from '@/store/cart/cartSlice';
import { useVehicles, useProperties, useCartActions } from '@/hooks';
import type { Vehicle, Document, Payment } from '@/types/cart.types';
import type { VehicleData } from '@/types/validity.types';
import { computeDays } from '@/utils/validities';
import { buildValidityCacheKey, getCachedValidity } from '@/utils/validityCache';

const formatDate = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return undefined;
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d).replace(/\./g, '').replace(/ de /g, ' ');
  } catch {
    return undefined;
  }
};

export const useCartFromRedux = () => {
  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const { vehicles } = useVehicles();
  const { properties } = useProperties();

  // Adaptar ítems del store a pagos de vehículo / documento (propiedad)
  // Agrupar por vehículo para soportar múltiples vehículos
  interface VehicleWithPayments {
    vehicle: Vehicle;
    payments: Payment[];
  }
  
  const [vehiclesWithPayments, setVehiclesWithPayments] = useState<VehicleWithPayments[]>([]);
  const [documentPayments, setDocumentPayments] = useState<Payment[]>([]);

  // ===== FUNCIONES AUXILIARES PARA PROCESAR ITEMS =====

  /**
   * Extrae años de vigencias desde municipalInformation
   */
  const extractYearsFromMunicipalInfo = (item: typeof items[0]): number[] => {
    if (!item.municipalInformation || item.municipalInformation.length === 0) {
      return [];
    }

    const years = item.municipalInformation
      .map((m) => {
        const year = parseInt(m.validity.toString(), 10);
        return Number.isNaN(year) ? null : year;
      })
      .filter((year): year is number => year !== null);

    // Eliminar duplicados y ordenar descendente
    const uniqueYears = Array.from(new Set(years));
    const sortedYears = [...uniqueYears].sort((a, b) => b - a);
    return sortedYears;
  };

  /**
   * Extrae años de vigencias desde el cache
   */
  const extractYearsFromCache = (item: typeof items[0]): number[] => {
    if (!item.plate || !item.department) {
      return [];
    }

    const cacheKey = buildValidityCacheKey({
      plate: item.plate,
      department: item.department,
      title: 'Tran. Municipal',
    });

    if (!cacheKey) {
      return [];
    }

    const cachedEntry = getCachedValidity(cacheKey);
    if (!cachedEntry?.debtYears || cachedEntry.debtYears.length === 0) {
      return [];
    }

    const sortedYears = [...cachedEntry.debtYears].sort((a, b) => b - a);
    return sortedYears;
  };

  /**
   * Calcula validities, validity y daysRemaining para un item
   */
  const calculateValidityInfo = (
    item: typeof items[0],
    hasMunicipalInfo: boolean
  ): { validities: string[] | undefined; validity: string | undefined; daysRemaining: number | undefined; isPazYSalvo: boolean } => {
    // ✨ Si es "Tran. Municipal", intentar extraer años de municipalInformation o del cache
    const isTranMunicipal = item.name === "Tran. Municipal";
    
    if (isTranMunicipal) {
      // 1. Intentar extraer años de municipalInformation si existe y tiene elementos
      let uniqueYears: number[] = [];
      if (hasMunicipalInfo) {
        uniqueYears = extractYearsFromMunicipalInfo(item);
      }
      
      // 2. Si no se pudieron extraer años de municipalInformation, buscar en el cache
      if (uniqueYears.length === 0) {
        uniqueYears = extractYearsFromCache(item);
      }
      
      // ✨ Formatear con "Vig." al inicio
      const validities = uniqueYears.length > 0
        ? uniqueYears.map((year) => `Vig. ${year}`)
        : undefined;
      
      const daysInfo = computeDays(item.date ?? undefined);
      const daysRemaining = daysInfo.daysLeft ?? undefined;
      
      // ✨ Si no hay vigencias Y el precio es 0, es "Paz y Salvo"
      // Si hay precio > 0, hay deudas pendientes aunque no haya vigencias en municipalInformation
      // IMPORTANTE: Si precio > 0, NO es "Paz y Salvo", incluso si no se pueden extraer las vigencias
      const isPazYSalvo = uniqueYears.length === 0 && item.price === 0;
      
      return { validities, validity: undefined, daysRemaining, isPazYSalvo };
    }

    // Para otros tipos de validez (no "Tran. Municipal")
    const daysInfo = computeDays(item.date ?? undefined);
    const daysRemaining = daysInfo.daysLeft ?? undefined;
    const validity = formatDate(item.date ?? undefined);
    return { validities: undefined, validity, daysRemaining, isPazYSalvo: false };
  };

  /**
   * Recalcula el precio si hay municipalInformation
   */
  const calculateItemPrice = (
    item: typeof items[0],
    hasMunicipalInfo: boolean,
    dispatch: ReturnType<typeof useDispatch>
  ): number => {
    if (!hasMunicipalInfo || !item.municipalInformation) {
      return item.price;
    }

    const calculatedPrice = item.municipalInformation.reduce((sum, m) => {
      const itemTotal = m.totalTransit + m.transitSystem + m.totalConsortium;
      return sum + itemTotal;
    }, 0);

    if (calculatedPrice !== item.price) {
      dispatch(updateItemPrice({ id: item.id, price: calculatedPrice }));
    }

    return calculatedPrice;
  };

  /**
   * Crea un Payment desde un item del carrito
   */
  const createPaymentFromItem = (
    item: typeof items[0],
    dispatch: ReturnType<typeof useDispatch>
  ): Payment => {
    const isTranMunicipal = item.name === "Tran. Municipal";
    const hasMunicipalInfo = !!(isTranMunicipal && item.municipalInformation && item.municipalInformation.length > 0);

    const { validities, validity, daysRemaining } = calculateValidityInfo(item, hasMunicipalInfo);
    const calculatedPrice = calculateItemPrice(item, hasMunicipalInfo, dispatch);

    // ✨ Determinar si hay deudas pendientes
    // REGLA PRINCIPAL: Si precio > 0, hay deudas pendientes (independientemente de si se pueden extraer vigencias)
    // Hay deudas si:
    // 1. Es "Tran. Municipal" Y
    // 2. Precio > 0
    const hasDebts = isTranMunicipal && calculatedPrice > 0;
    
    // ✨ Mostrar checkbox solo si hay deudas pendientes
    const showCheckbox = isTranMunicipal && hasDebts;

    // Determinar el status con tipo literal explícito
    const status: Payment['status'] = hasDebts ? 'expired' : 'selected';

    const result: Payment = {
      id: item.id,
      name: item.name,
      price: calculatedPrice,
      status,
      isSelected: true,
      validity,
      daysRemaining: hasDebts ? undefined : daysRemaining, // ✨ Cuando hay deudas, no mostrar días (mostrar "Pend.")
      validities,
      showCheckbox,
    };

    return result;
  };

  /**
   * Construye un Vehicle desde un item y un vehículo encontrado
   */
  const buildVehicleFromItem = (
    firstItem: typeof items[0],
    foundVehicle: VehicleData | undefined
  ): Vehicle => {
    const department = foundVehicle?.meta?.department ?? firstItem.department ?? '';
    const city = foundVehicle?.meta?.city ?? firstItem.municipality ?? '';
    const displacement = foundVehicle?.meta?.cc ?? firstItem.displacement ?? '';
    const plate = foundVehicle?.plate ?? firstItem.plate ?? '';

    return {
      plate,
      location: [department, city].filter(Boolean).join(' '),
      department,
      municipality: city,
      make: foundVehicle?.meta?.make ?? firstItem.make ?? '',
      model: foundVehicle?.meta?.year ?? firstItem.model ?? '',
      type: foundVehicle?.meta?.kind ?? firstItem.type ?? '',
      displacement,
      engine: displacement,
    };
  };

  /**
   * Construye un VehicleWithPayments desde un grupo de items
   */
  const buildVehicleWithPayments = (
    itemsAndPayments: { item: typeof items[0]; payment: Payment }[],
    vehicles: VehicleData[]
  ): VehicleWithPayments => {
    const firstItem = itemsAndPayments[0].item;
    const foundVehicle = vehicles.find((x) => x.id === firstItem.entityId);
    const vehicle = buildVehicleFromItem(firstItem, foundVehicle);

    return {
      vehicle,
      payments: itemsAndPayments.map(({ payment }) => payment),
    };
  };

  useEffect(() => {
    const vehicleItemsMap = new Map<string, { item: typeof items[0]; payment: Payment }[]>();
    const dPays: Payment[] = [];
    
    items.forEach((it) => {
      const payment = createPaymentFromItem(it, dispatch);

      if (it.category === 'vehicle') {
        const vehicleKey = it.plate ?? it.entityId ?? 'unknown';
        if (!vehicleItemsMap.has(vehicleKey)) {
          vehicleItemsMap.set(vehicleKey, []);
        }
        vehicleItemsMap.get(vehicleKey)!.push({ item: it, payment });
      } else {
        dPays.push(payment);
      }
    });
    
    const vehiclesWithPaymentsArray: VehicleWithPayments[] = Array.from(vehicleItemsMap.entries())
      .map(([, itemsAndPayments]) => buildVehicleWithPayments(itemsAndPayments, vehicles));
    
    setVehiclesWithPayments(vehiclesWithPaymentsArray);
    setDocumentPayments(dPays);
  }, [items, vehicles, dispatch]);

  // Mantener vehicleHeader para compatibilidad (usar el primer vehículo si existe)
  const vehicleHeader: Vehicle = useMemo(() => {
    if (vehiclesWithPayments.length === 0) {
      return { plate: '', location: '', department: '', municipality: '', make: '', model: '', type: '', displacement: '', engine: '' };
    }
    return vehiclesWithPayments[0].vehicle;
  }, [vehiclesWithPayments]);
  
  // Array plano de todos los pagos de vehículos (para compatibilidad con código existente)
  const vehiclePayments: Payment[] = useMemo(() => {
    return vehiclesWithPayments.flatMap(vwp => vwp.payments);
  }, [vehiclesWithPayments]);

  const documentHeader: Document = useMemo(() => {
    const firstDocItem = items.find((it) => it.category !== 'vehicle');
    if (!firstDocItem) {
      return { id: '', number: '', entity: '', filingDate: '', department: '', grantor: '', beneficiary: '' };
    }
    const p = properties.find((x) => x.id === firstDocItem.entityId);
    const department = p?.department ?? '';
    const address = p?.address ?? '';
    return {
      id: firstDocItem.entityId ?? '',
      number: address,
      entity: 'Propiedad',
      filingDate: '',
      department,
      grantor: '',
      beneficiary: '',
    };
  }, [items, properties]);

  // Selecciones y totales
  const selectedVehicle = useMemo(() => vehiclePayments.filter((p) => p.isSelected), [vehiclePayments]);
  const selectedDocument = useMemo(() => documentPayments.filter((p) => p.isSelected), [documentPayments]);
  const selectedCount = selectedVehicle.length + selectedDocument.length;
  const hasSelectedPayments = selectedCount > 0;
  const total = useMemo(() => {
    return [...selectedVehicle, ...selectedDocument].reduce((acc, p) => acc + p.price, 0);
  }, [selectedVehicle, selectedDocument]);

  // ===== FUNCIONES AUXILIARES PARA HANDLERS =====

  /**
   * Toggle el estado de selección de un pago específico
   */
  const togglePaymentSelection = (payment: Payment, paymentId: string): Payment => {
    return payment.id === paymentId 
      ? { ...payment, isSelected: !payment.isSelected } 
      : payment;
  };

  /**
   * Actualiza los pagos de un vehículo con pagos
   */
  const updateVehiclePayments = (
    vwp: VehicleWithPayments,
    paymentId: string
  ): VehicleWithPayments => {
    return {
      ...vwp,
      payments: vwp.payments.map((p) => togglePaymentSelection(p, paymentId)),
    };
  };

  // Handlers de UI
  const handleVehiclePaymentSelect = useCallback((paymentId: string) => {
    setVehiclesWithPayments((prev) =>
      prev.map((vwp) => updateVehiclePayments(vwp, paymentId))
    );
  }, []);

  const handleDocumentPaymentSelect = useCallback((paymentId: string) => {
    setDocumentPayments((prev) => 
      prev.map((p) => togglePaymentSelection(p, paymentId))
    );
  }, []);

  // Acciones existentes (navegación)
  const { handlePaymentMethod, handleGoBack, handleGoHome } = useCartActions({ vehiclePayments, documentPayments });

  return {
    // Datos
    vehicle: vehicleHeader, // Mantener para compatibilidad
    document: documentHeader,
    vehiclePayments, // Array plano para compatibilidad
    vehiclesWithPayments, // Nuevo: array agrupado por vehículo
    documentPayments,

    // Cálculos
    total,
    selectedCount,
    hasSelectedPayments,

    // Acciones
    handleVehiclePaymentSelect,
    handleDocumentPaymentSelect,
    handlePaymentMethod,
    handleGoBack,
    handleGoHome,
  };
};


