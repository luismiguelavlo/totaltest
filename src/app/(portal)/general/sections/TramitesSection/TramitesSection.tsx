import React, { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Banner from "../../information-banner/Banner";
import { SectionBar } from "../../../_components/section-bar/SectionBar";
import ValiditiesBanner from "../../validities-banner/ValiditiesBanner";
import { SwiperSlide } from "swiper/react";
import CardValidities from "../../../_components/card-validities/CardValidities";
import SectionButton from "../../../_components/section-button/SectionButton";
import CtaHistories from "../../cta-histories/CtaHistories";
import EntitySummary from "../../components/EntitySummary/EntitySummary";
import { useVehicles, useUserVehicles, useImmovables, usePropertyIcons, useAuth, useProcessedVehicles, useCacheChangeDetection } from "@/hooks";
import { computeDays, shouldShowWarning } from "@/utils/validities";
import { ValidityData, VehicleData } from "@/types/validity.types";
import { buildValidityCacheKey, getPendingRequest, getCachedValidity } from "@/utils/validityCache";
import { getCachedImmovables } from "@/utils/entitiesCache";
import styles from "./TramitesSection.module.scss";

// Helper: Extraer serviceType de un reminder
const extractServiceTypeFromReminder = (
  rem: any,
  serviceTypeNameById: Record<string, string>
): void => {
  const remWithServiceType = rem as { serviceType?: { id: string; name: string } };
  const st = remWithServiceType.serviceType;
  if (st?.id && st?.name && !serviceTypeNameById[st.id]) {
    serviceTypeNameById[st.id] = st.name;
  }
};

// Helper: Procesar reminders de un immovable
const processImmovableReminders = (
  imm: any,
  serviceTypeNameById: Record<string, string>
): void => {
  (imm.reminders ?? []).forEach((rem: any) => {
    extractServiceTypeFromReminder(rem, serviceTypeNameById);
  });
};

// Helper: Construir diccionario de serviceType por ID
const buildServiceTypeNameById = (immovables: any[]): Record<string, string> => {
  const serviceTypeNameById: Record<string, string> = {};
  immovables.forEach((imm) => {
    processImmovableReminders(imm, serviceTypeNameById);
  });
  return serviceTypeNameById;
};

// Helper: Obtener título del reminder
const getReminderTitle = (
  remTyped: { serviceType?: { id: string; name: string } | Array<{ name: string }>; serviceTypeId?: string },
  serviceTypeNameById: Record<string, string>
): string => {
  if (Array.isArray(remTyped.serviceType)) {
    return remTyped.serviceType.map((s) => s?.name).filter(Boolean).join(' / ');
  }
  return remTyped.serviceType?.name ?? (serviceTypeNameById[remTyped.serviceTypeId ?? ''] ?? 'Servicio');
};

// Helper: Convertir dueDate a string ISO
const convertDueDateToISO = (dueDate: Date | string | undefined): string => {
  if (!dueDate) {
    return '';
  }

  if (dueDate instanceof Date) {
    return dueDate.toISOString();
  }

  if (typeof dueDate === 'string') {
    const dateObj = new Date(dueDate);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj.toISOString();
    }
  }

  return '';
};

// Helper: Calcular estado de validez
const calculateValidityStatus = (dateStr: string, title: string): 'active' | 'expired' | 'no-date' | 'pending' | 'warning' => {
  if (!dateStr) {
    return 'no-date';
  }

  const { status: computedStatus, daysLeft } = computeDays(dateStr);
  
  if (computedStatus === 'expired') {
    return 'expired';
  }

  if (computedStatus === 'active' && daysLeft !== null) {
    return shouldShowWarning('property', title, daysLeft) ? 'warning' : 'active';
  }

  return 'active';
};

// Helper: Mapear reminder a validez
const mapReminderToValidity = (
  r: any,
  serviceTypeNameById: Record<string, string>
) => {
  const remTyped = r as { serviceType?: { id: string; name: string } | Array<{ name: string }>; serviceTypeId?: string };
  const title = getReminderTitle(remTyped, serviceTypeNameById);
  const dateISO = convertDueDateToISO(r.dueDate);
  const dateStr = dateISO ? dateISO.slice(0, 10) : '';
  const status = calculateValidityStatus(dateStr, title);

  return {
    id: r.id,
    title,
    date: dateStr,
    status,
    type: 'property' as const,
  };
};

// ============================================
// ✨ COMPONENTES MEMOIZADOS PARA OPTIMIZACIÓN
// ============================================

interface VehicleValidityButtonProps {
  validity: ValidityData;
  vehicleId: string;
  vehiclePlate: string;
  onOpenDetail: (vehicleId: string, validityId: string, title: string) => void;
}

/**
 * Botón de validez de vehículo extraído para reducir niveles de anidación
 * ✨ OPTIMIZADO: Memoizado con comparación personalizada para evitar re-renders innecesarios
 */
const VehicleValidityButton: React.FC<VehicleValidityButtonProps> = React.memo(({ 
  validity, 
  vehicleId, 
  vehiclePlate,
  onOpenDetail 
}) => {
  const handleClick = React.useCallback(() => {
    onOpenDetail(vehicleId, validity.id, validity.title);
  }, [vehicleId, vehiclePlate, validity.id, validity.title, onOpenDetail]);

  const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenDetail(vehicleId, validity.id, validity.title);
    }
  }, [vehicleId, vehiclePlate, validity.id, validity.title, onOpenDetail]);

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{ display: 'contents', background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
      aria-label={`Ver detalles de ${validity.title} del vehículo ${vehiclePlate}`}
    >
      <CardValidities.Validities.Validity
        title={validity.title}
        date={validity.date}
        status={validity.status}
        type="vehicle"
      />
    </button>
  );
}, (prevProps, nextProps) => {
  // Comparación personalizada: solo re-renderizar si cambian datos relevantes
  // ⚠️ IMPORTANTE: La comparación debe retornar true si las props SON IGUALES (no re-renderizar)
  // y false si las props SON DIFERENTES (sí re-renderizar)
  const areEqual = (
    prevProps.validity.id === nextProps.validity.id &&
    prevProps.validity.status === nextProps.validity.status &&
    prevProps.validity.date === nextProps.validity.date &&
    prevProps.validity.title === nextProps.validity.title &&
    prevProps.vehicleId === nextProps.vehicleId &&
    prevProps.vehiclePlate === nextProps.vehiclePlate
  );
  return areEqual;
});

VehicleValidityButton.displayName = 'VehicleValidityButton';

interface VehicleCardProps {
  vehicle: VehicleData;
  onVigenciasClick: () => void;
  onOpenDetail: (vehicleId: string, validityId: string, title: string) => void;
}

/**
 * Tarjeta de vehículo extraída para reducir niveles de anidación
 * ✨ OPTIMIZADO: Memoizado con comparación personalizada para evitar re-renders innecesarios
 */
const VehicleCard: React.FC<VehicleCardProps> = React.memo(({ 
  vehicle, 
  onVigenciasClick,
  onOpenDetail 
}) => {
  return (
    <div className="entity--vehicle">
      <CardValidities>
        <CardValidities.VehiclesHeader 
          vehicle={vehicle} 
          onVigenciasClick={onVigenciasClick}
        />
        <CardValidities.Validities>
          {vehicle.validities.slice(0, 4).map((validity: ValidityData) => (
            <VehicleValidityButton
              key={`${validity.id}-${validity.date}`}
              validity={validity}
              vehicleId={vehicle.id}
              vehiclePlate={vehicle.plate}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </CardValidities.Validities>
      </CardValidities>
    </div>
  );
}, (prevProps, nextProps) => {
  // Comparación personalizada: solo re-renderizar si cambian datos relevantes
  // ⚠️ IMPORTANTE: La comparación debe retornar true si las props SON IGUALES (no re-renderizar)
  // y false si las props SON DIFERENTES (sí re-renderizar)
  
  // Si cambia el ID, placa o imagen, sí re-renderizar
  if (prevProps.vehicle.id !== nextProps.vehicle.id) return false;
  if (prevProps.vehicle.plate !== nextProps.vehicle.plate) return false;
  if (prevProps.vehicle.image !== nextProps.vehicle.image) return false;
  
  // Comparar valididades: solo re-renderizar si cambia cantidad o datos relevantes
  if (prevProps.vehicle.validities.length !== nextProps.vehicle.validities.length) return false;
  
  // Comparar cada validez (solo las primeras 4 que se muestran)
  const maxValidities = Math.min(4, prevProps.vehicle.validities.length);
  for (let i = 0; i < maxValidities; i++) {
    const prevValidity = prevProps.vehicle.validities[i];
    const nextValidity = nextProps.vehicle.validities[i];
    
    // Si alguna validez cambió, sí re-renderizar
    if (
      prevValidity.id !== nextValidity.id ||
      prevValidity.status !== nextValidity.status ||
      prevValidity.date !== nextValidity.date ||
      prevValidity.title !== nextValidity.title
    ) {
      return false; // Props diferentes, sí re-renderizar
    }
  }
  
  // Si llegamos aquí, las props son iguales, no re-renderizar
  return true; // Props iguales, no re-renderizar
});

VehicleCard.displayName = 'VehicleCard';

interface TramitesSectionProps {
  onRequestCreateVehicle?: () => void;
  onRequestCreateProperty?: () => void;
}

const TramitesSection: React.FC<TramitesSectionProps> = React.memo(function TramitesSection({
  onRequestCreateVehicle,
  onRequestCreateProperty,
}) {
  const renderStartTime = React.useRef(performance.now());
  
  const { vehicles, set: setVehicles } = useVehicles();
  const { fetchVehicles, loading: loadingVehicles } = useUserVehicles();
  const { items: immovables, loading: loadingProperties, fetch: fetchProperties } = useImmovables();
  const { getIcon } = usePropertyIcons();
  const { authState, isAuthenticated, isGuestMode: isGuestModeFromAuth } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Verificar modo invitado desde URL y Redux para mayor confiabilidad
  const isGuestModeFromUrl = searchParams.get('mode') === 'guest';
  const isGuestMode = isGuestModeFromAuth || isGuestModeFromUrl;
  
  // Medir tiempo de renderizado completo (solo referencia interna, sin log)
  React.useEffect(() => {
    const renderEndTime = performance.now();
    const _renderTime = renderEndTime - renderStartTime.current;
  });
  
  // ✨ OPTIMIZACIÓN: Refs para handlers estables (evitan recreación de funciones)
  const routerRef = React.useRef(router);
  const isGuestModeRef = React.useRef(isGuestMode);
  const isAuthenticatedRef = React.useRef(isAuthenticated);
  const fetchVehiclesRef = React.useRef(fetchVehicles);
  const fetchPropertiesRef = React.useRef(fetchProperties);
  const hasFetchedVehiclesRef = React.useRef(false);
  const hasFetchedPropertiesRef = React.useRef(false);
  const prevAuthStateRef = React.useRef<string | null>(null);
  
  // Actualizar refs cuando cambian los valores (sin disparar efectos)
  React.useEffect(() => {
    routerRef.current = router;
    isGuestModeRef.current = isGuestMode;
    isAuthenticatedRef.current = isAuthenticated;
    fetchVehiclesRef.current = fetchVehicles;
    fetchPropertiesRef.current = fetchProperties;
  }, [router, isGuestMode, isAuthenticated, fetchVehicles, fetchProperties]);
  
  // ✅ OPTIMIZADO: Cargar vehículos solo una vez cuando se cumplen las condiciones
  // Usa refs para evitar dependencias innecesarias y re-ejecuciones
  React.useEffect(() => {
    const prevAuthState = prevAuthStateRef.current;
    prevAuthStateRef.current = authState;

    // Solo ejecutar cuando authState cambia a 'authenticated' por primera vez
    const isAuthStateTransition = prevAuthState !== 'authenticated' && authState === 'authenticated';
    
    // Solo cargar si:
    // 1. No es modo invitado
    // 2. Está autenticado
    // 3. Redux está vacío (no hay vehículos cargados)
    // 4. No se ha cargado antes
    // 5. El estado de auth cambió a 'authenticated'
    if (
      !isGuestModeRef.current && 
      isAuthenticatedRef.current && 
      vehicles.length === 0 && 
      !hasFetchedVehiclesRef.current &&
      isAuthStateTransition
    ) {
      const startTime = performance.now();
      hasFetchedVehiclesRef.current = true;
      const fetchPromise = fetchVehiclesRef.current();
      
      // fetchVehicles puede retornar undefined en algunos casos (cache, modo invitado)
      if (fetchPromise instanceof Promise) {
        fetchPromise
          .then(() => {
            const endTime = performance.now();
            const _fetchTime = endTime - startTime;
          })
          .catch((error: unknown) => {
            const endTime = performance.now();
            const _errorTime = endTime - startTime;
            // Log error for debugging but don't expose to user
            console.error('Error fetching vehicles:', error);
          });
      } else {
        // Si retorna undefined (cache o modo invitado), medir tiempo de ejecución
        const endTime = performance.now();
        const _cacheTime = endTime - startTime;
      }
    }
  }, [authState, vehicles.length]); // Solo depende de authState y vehicles.length
  
  // ✨ OPTIMIZADO: Usar hook personalizado para detectar cambios en el cache
  // El hook encapsula toda la lógica de detección y solo actualiza Redux cuando hay cambios reales
  const updateVehiclesIfCacheChanged = useCacheChangeDetection(vehicles, isGuestMode, isAuthenticated);
  
  React.useEffect(() => {
    updateVehiclesIfCacheChanged(setVehicles);
  }, [updateVehiclesIfCacheChanged, setVehicles]);
  
  
  // ✨ Cargar propiedades solo si Redux está vacío
  // Esto evita recargas innecesarias cuando ya hay datos en Redux
  // ✅ CORREGIDO: Usar refs para evitar múltiples llamadas cuando fetchProperties se recrea
  React.useEffect(() => {
    // Verificar cache antes de decidir si cargar
    const cachedImmovables = getCachedImmovables();
    const hasCache = cachedImmovables !== null;
    
    // Si hay propiedades, resetear el flag para permitir recargas futuras si es necesario
    if (immovables.length > 0) {
      hasFetchedPropertiesRef.current = false;
    }
    
    // Solo cargar si:
    // 1. No es modo invitado
    // 2. Redux está vacío (no hay propiedades cargadas)
    // 3. No se ha cargado antes
    // 4. No hay cache (si hay cache, ya se cargó antes)
    if (!isGuestMode && immovables.length === 0 && !hasFetchedPropertiesRef.current && !hasCache) {
      hasFetchedPropertiesRef.current = true;
      fetchPropertiesRef.current();
    }
  }, [isGuestMode, immovables.length]);

  // Helper: Mapear reminders a valididades
  const mapRemindersToValidities = React.useCallback(
    (reminders: any[], serviceTypeNameById: Record<string, string>) => {
      return reminders.map((r: any) => mapReminderToValidity(r, serviceTypeNameById));
    },
    []
  );

  // Helper: Mapear immovable a propiedad
  const mapImmovableToProperty = React.useCallback((i: any, serviceTypeNameById: Record<string, string>) => {
    const reminders = i.reminders ?? [];
    const mappedValidities = mapRemindersToValidities(reminders, serviceTypeNameById);
    const savedIcon = getIcon(i.id);
    
    return {
      id: i.id,
      propertyName: i.name,
      image: savedIcon ?? "/imgs/house_3d.png",
      meta: {
        department: i.department,
        city: i.city,
        address: i.address,
        immovableType: i.immovableType,
      },
      validities: mappedValidities,
    };
  }, [getIcon, mapRemindersToValidities]);

  // Transformar immovables a formato PropertyData (igual que PropertiesSection)
  const properties = useMemo(() => {
    if (!immovables || immovables.length === 0) {
      return [];
    }
    
    const serviceTypeNameById = buildServiceTypeNameById(immovables);
    return immovables.map((i) => mapImmovableToProperty(i, serviceTypeNameById));
  }, [immovables, mapImmovableToProperty]);
  
  // ✨ OPTIMIZADO: Handler estable usando ref para evitar recreación
  const openDetail = React.useCallback((id: string, validityId: string, title: string, isProperty?: boolean) => {
    const t = encodeURIComponent(title);
    const entity = isProperty ? 'property' : 'vehicle';
    const href = `/general/validities/detail?title=${t}&entity=${entity}&id=${encodeURIComponent(id)}&validityId=${encodeURIComponent(validityId)}`;

    try {
      routerRef.current.push(href);
    } catch (error: unknown) {
      // Error al navegar - log para debugging pero no exponer al usuario
      console.error('Error navigating to detail:', error);
    }
  }, []); // Sin dependencias - usa ref

  // Helper: Crear handler para una validez de propiedad
  const createPropertyValidityHandler = React.useCallback(
    (propertyId: string, validity: ValidityData): () => void => {
      return () => {
        const t = encodeURIComponent(validity.title);
        const href = `/general/validities/detail?title=${t}&entity=property&id=${encodeURIComponent(propertyId)}&validityId=${encodeURIComponent(validity.id)}`;

        try {
          routerRef.current.push(href);
        } catch (error: unknown) {
          // Error al navegar - log para debugging pero no exponer al usuario
          console.error('Error navigating to property detail:', error);
        }
      };
    },
    []
  );

  // ✨ OPTIMIZADO: Mapa memoizado de handlers para propiedades
  // Evita recrear handlers en cada render, mejorando el rendimiento
  const propertyValidityHandlers = useMemo(() => {
    const handlers = new Map<string, () => void>();
    
    properties.forEach((property) => {
      const validitiesToProcess = property.validities.slice(0, 4);
      validitiesToProcess.forEach((validity: ValidityData) => {
        const key = `${property.id}:${validity.id}:${validity.title}`;
        if (!handlers.has(key)) {
          handlers.set(key, createPropertyValidityHandler(property.id, validity));
        }
      });
    });
    
    return handlers;
  }, [properties, createPropertyValidityHandler]);

  // ✨ Estado para forzar re-render cuando se actualiza el cache de valididades
  const [cacheUpdateTrigger, setCacheUpdateTrigger] = React.useState(0);
  
  // ✨ Forzar actualización de processedVehicles cuando cambian las fechas de valididades
  // Esto asegura que los cambios en Redux se reflejen inmediatamente en la UI
  const validityDatesHash = React.useMemo(() => {
    return vehicles
      .flatMap(v => v.validities.map(val => `${val.id}:${val.date}`))
      .join('|');
  }, [vehicles]);
  
  React.useEffect(() => {
    // Incrementar trigger cuando cambian las fechas (esto fuerza re-cálculo de useProcessedVehicles)
    setCacheUpdateTrigger(prev => prev + 1);
  }, [validityDatesHash]);

  // ✨ Escuchar eventos de actualización del cache para forzar re-evaluación de useProcessedVehicles
  React.useEffect(() => {
    const handleCacheUpdate = () => {
      // Incrementar el trigger para forzar re-evaluación de useProcessedVehicles
      setCacheUpdateTrigger((prev) => prev + 1);
    };

    if (typeof globalThis !== 'undefined' && 'addEventListener' in globalThis) {
      globalThis.addEventListener('validityCacheUpdated', handleCacheUpdate);

      return () => {
        globalThis.removeEventListener('validityCacheUpdated', handleCacheUpdate);
      };
    }
  }, []);

  // ✨ OPTIMIZACIÓN: Usar hook personalizado para procesar vehículos
  // Encapsula toda la lógica de corrección y cálculo de estados
  // cacheUpdateTrigger fuerza re-evaluación cuando se actualiza el cache
  const processedVehicles = useProcessedVehicles(vehicles, cacheUpdateTrigger);

  const openCreateVehicle = React.useCallback(() => {
    onRequestCreateVehicle?.();
  }, [onRequestCreateVehicle]);

  const openCreateProperty = React.useCallback(() => {
    onRequestCreateProperty?.();
  }, [onRequestCreateProperty]);

  const handleVigenciasClick = React.useCallback(() => {
    // ✨ Limpiar selección guardada en sessionStorage al navegar desde TramitesSection
    // Esto asegura que se preseleccionen todos los vehículos, no solo los guardados
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('vehiclePayments_selection');
    }
    
    // Preservar el parámetro mode=guest si está presente
    const guestParam = isGuestModeRef.current ? '?mode=guest' : '';
    routerRef.current.push(`/general/validities/vehicle-payments${guestParam}`);
  }, []); // Sin dependencias - usa refs

  // Helper: Renderizar valididades de una propiedad
  const renderPropertyValidities = React.useCallback(
    (property: any, propertyValidityHandlers: Map<string, () => void>) => {
      return property.validities.slice(0, 4).map((validity: ValidityData) => {
        const handlerKey = `${property.id}:${validity.id}:${validity.title}`;
        const handler = propertyValidityHandlers.get(handlerKey);
        
        return (
          <button
            key={validity.id}
            type="button"
            onClick={handler}
            style={{ display: 'contents', background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
            aria-label={`Ver detalles de ${validity.title} de la propiedad ${property.propertyName}`}
          >
            <CardValidities.Validities.Validity
              title={validity.title}
              date={validity.date}
              status={validity.status}
              type="property"
            />
          </button>
        );
      });
    },
    []
  );

  // Helper: Renderizar contenido de propiedades
  const renderPropertiesContent = React.useCallback(() => {
    // ✨ Verificar cache para saber si ya se intentó cargar
    // Si hay cache (incluso vacío), significa que ya se intentó cargar y no hay items
    const cachedImmovables = getCachedImmovables();
    const hasCache = cachedImmovables !== null;
    const hasEmptyCache = hasCache && cachedImmovables.length === 0;
    
    // ✨ NO mostrar skeleton si:
    // 1. Ya hay cache vacío (significa que ya se intentó cargar y no hay items)
    // 2. O si ya se completó la carga y no hay items
    if (hasEmptyCache) {
      // Mostrar estado vacío directamente
      return (
        <SwiperSlide className={styles.emptySlide}>
          <button
            type="button"
            onClick={openCreateProperty}
            aria-label="Añadir propiedad"
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
          >
            <output className={styles.emptyStateHouse} aria-live="polite">
              <img src="/imgs/housenew.svg" alt="Sin propiedades" className={styles.emptyImage} />
              <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
                <i className={`pi pi-plus-circle ${styles.emptyIcon}`} aria-hidden="true" />
                <span>Añadir propiedad</span>
              </div>
            </output>
          </button>
        </SwiperSlide>
      );
    }
    
    // ✨ Solo mostrar skeleton si está cargando Y no hay cache (primera carga)
    if (loadingProperties && (properties ?? []).length === 0 && !hasCache) {
      return (
        <>
          {renderPropertyCardSkeleton(0)}
          {renderPropertyCardSkeleton(1)}
        </>
      );
    }

    if ((properties ?? []).length === 0) {
      return (
        <SwiperSlide className={styles.emptySlide}>
          <button
            type="button"
            onClick={openCreateProperty}
            aria-label="Añadir propiedad"
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
          >
            <output className={styles.emptyStateHouse} aria-live="polite">
              <img src="/imgs/housenew.svg" alt="Sin propiedades" className={styles.emptyImage} />
              <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
                <i className={`pi pi-plus-circle ${styles.emptyIcon}`} aria-hidden="true" />
                <span>Añadir propiedad</span>
              </div>
            </output>
          </button>
        </SwiperSlide>
      );
    }

    return (
      <>
        {(properties ?? []).slice(0, 3).map((property) => (
          <SwiperSlide key={property.id}>
            <div className="entity--property">
              <CardValidities>
                <CardValidities.PropertyHeader property={property} variant="lista" />
                <EntitySummary.Property property={property} />
                <CardValidities.Validities>
                  {renderPropertyValidities(property, propertyValidityHandlers)}
                </CardValidities.Validities>
              </CardValidities>
            </div>
          </SwiperSlide>
        ))}
      </>
    );
  }, [loadingProperties, properties, openCreateProperty, renderPropertyValidities, propertyValidityHandlers]);

  // Helper: Verificar si un vehículo está cargando (especialmente "Tran. Municipal")
  const isVehicleLoading = React.useCallback((vehicle: any): boolean => {
    // Si no tiene "Tran. Municipal", no necesita carga adicional
    const hasTranMunicipal = (vehicle.validities ?? []).some((v: ValidityData) => v.title === "Tran. Municipal");
    if (!hasTranMunicipal) {
      return false;
    }

    // Verificar si tiene cache válido o request pendiente
    const cacheKey = buildValidityCacheKey({
      plate: vehicle.plate,
      department: vehicle.meta?.department,
      title: "Tran. Municipal",
    });

    if (!cacheKey) {
      return false; // No se puede construir la key, asumir que no está cargando
    }

    // ✨ Leer cache y request pendiente
    const cachedEntry = getCachedValidity(cacheKey);
    const hasPendingRequest = getPendingRequest(cacheKey) !== null;
    
    // Si hay request pendiente, está cargando
    if (hasPendingRequest) {
      return true;
    }
    
    // ✨ Si no hay cache válido, está cargando (aunque no haya request pendiente aún)
    // Esto permite mostrar skeleton mientras se espera que el preload inicie
    return !cachedEntry;
  }, []);


  // Helper: Renderizar skeleton de card de vehículo
  const renderVehicleCardSkeleton = React.useCallback((index: number, plate?: string) => (
    <SwiperSlide key={plate ? `skeleton-${plate}` : `skeleton-initial-${index}`}>
      <div className="entity--vehicle">
        <div
          className={styles.skeletonCard}
          aria-busy="true"
          aria-live="polite"
          aria-label={plate ? `Cargando vehículo ${plate}` : "Cargando vehículo"}
        >
          {/* Header */}
          <div className={styles.skeletonHeader} />
          
          {/* Detalles del vehículo - 3 líneas */}
          <div className={styles.skeletonVehicleDetails}>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
          </div>
          
          {/* Lista de valididades - según diseño de Figma: 1 item con contenedor */}
          <div className={styles.skeletonValiditiesList}>
            <div className={styles.skeletonValidityContainer}>
            <div className={styles.skeletonValidityItem} />
            </div>
          </div>
        </div>
      </div>
    </SwiperSlide>
  ), []);

  const renderPropertyCardSkeleton = React.useCallback((index: number) => (
    <SwiperSlide key={`property-skeleton-${index}`}>
      <div className="entity--property">
        <div
          className={styles.skeletonCard}
          aria-busy="true"
          aria-live="polite"
          aria-label="Cargando propiedad"
        >
          <div className={styles.skeletonHeader} />
          <div className={styles.skeletonVehicleDetails}>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
            <div className={styles.skeletonDetailItem}>
              <div className={styles.skeletonDetailValue} />
              <div className={styles.skeletonDetailValue} />
            </div>
          </div>
          <div className={styles.skeletonValiditiesList}>
            <div className={styles.skeletonValidityContainer}>
            <div className={styles.skeletonValidityItem} />
            </div>
          </div>
        </div>
      </div>
    </SwiperSlide>
  ), []);

  // Helper: Renderizar contenido de vehículos
  const renderVehiclesContent = () => {
    // ✨ Caso 1: Cargando lista inicial (no hay vehículos aún)
    if (loadingVehicles && vehicles.length === 0) {
      return (
        <>
          {renderVehicleCardSkeleton(0)}
          {renderVehicleCardSkeleton(1)}
        </>
      );
    }

    // ✨ Caso 2: No hay vehículos y no está cargando
    if (vehicles.length === 0 && !loadingVehicles) {
      return (
        <SwiperSlide className={styles.emptySlide}>
          <button
            type="button"
            className={styles.emptySlide}
            onClick={openCreateVehicle}
            aria-label="Añadir vehículo"
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
          >
            <output className={styles.emptyState} aria-live="polite">
              <img src="/imgs/carnew.svg" alt="Sin vehículos" className={styles.emptyImage} />
              <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
                <i className={`pi pi-plus-circle ${styles.emptyIcon}`} aria-hidden="true" />
                <span>Añadir vehículo</span>
              </div>
            </output>
          </button>
        </SwiperSlide>
      );
    }

    // ✨ Caso 3: Hay vehículos - mostrar cada uno según su estado individual
    // Mostrar vehículos reales para los que ya terminaron de cargar
    // Mostrar skeletons solo para los que aún están cargando
    return (
      <>
        {processedVehicles.slice(0, 3).map((vehicle: VehicleData) => {
          const isLoading = isVehicleLoading(vehicle);
          
          if (isLoading) {
            // Mostrar skeleton para este vehículo específico
            return renderVehicleCardSkeleton(0, vehicle.plate);
          }
          
          // Mostrar vehículo real
          // ⚠️ IMPORTANTE: Key incluye fechas de valididades para forzar re-render cuando cambian
          const validityDatesKey = vehicle.validities.slice(0, 4).map(v => v.date).join('-');
          return (
          <SwiperSlide key={`${vehicle.id}-${validityDatesKey}`}>
            <VehicleCard
              vehicle={vehicle}
              onVigenciasClick={handleVigenciasClick}
              onOpenDetail={openDetail}
            />
          </SwiperSlide>
          );
        })}
      </>
    );
  };
  
  return (
    <div className={styles.section}>
      <Banner />
      
      {/* Sección Vehículos - Solo para usuarios autenticados */}
      {!isGuestMode && (
        <>
          <SectionBar
            showTitle={true}
            showButtonBack={false}
            showButtonRight={false}
            showShoppingCart={false}
            title="Próximas vigencias vehiculares"
          />
      <ValiditiesBanner>
        {renderVehiclesContent()}
      </ValiditiesBanner>
        </>
      )}
      
      {/* Botón Pago de Vigencias Vehiculares - Para todos los usuarios */}
      {isGuestMode && (
      <SectionBar
        showTitle={true}
        showButtonBack={false}
        showButtonRight={false}
        showShoppingCart={false}
        title="Vehículos"
      />
      )}
      <button
        type="button"
        onClick={() => {
          // ✨ Limpiar selección guardada en sessionStorage al navegar desde TramitesSection
          // Esto asegura que se preseleccionen todos los vehículos, no solo los guardados
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem('vehiclePayments_selection');
          }
          
          const guestParam = isGuestMode ? '?mode=guest' : '';
          router.push(`/general/validities/vehicle-payments${guestParam}`);
        }}
        style={{ display: 'contents', background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
        aria-label="Ir a Pago de Vigencias Vehiculares"
      >
      <div className="entity--vehicle">
        <SectionButton variant="ghost">
          <SectionButton.Icon
            iconName="carnew"
            extension="svg"
            width={24}
            height={24}
          />
          <SectionButton.ContentText
            title="Pago de Vigencias Vehiculares"
            details={isGuestMode ? "Consultar vigencias vehiculares" : "Consultar múltiples vig. de tus vehículos"}
          />
        </SectionButton>
      </div>
      </button>
      
      {/* Sección Propiedades - Solo para usuarios autenticados */}
      {!isGuestMode && (
        <>
          <SectionBar
            showTitle={true}
            showButtonBack={false}
            showButtonRight={false}
            showShoppingCart={false}
            title="Mis propiedades"
          />
      <ValiditiesBanner>
        {renderPropertiesContent()}
      </ValiditiesBanner>
        </>
      )}
      
      <button
        type="button"
        onClick={() => router.push('/request-appointment')}
        style={{ display: 'contents', background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
        aria-label="Ir a reserva de turno"
      >
      </button>
      {/* Histórico de trámites - Solo para usuarios autenticados */}
      {!isGuestMode && (
        <>
          <SectionBar
            showTitle={true}
            showButtonBack={false}
            showButtonRight={false}
            showShoppingCart={false}
            title="Historico de trámites"
          />

      <div className={styles.ctaHistoriesContainer}>
        <button
          type="button"
          onClick={() => router.push('/general/history/vehicles')}
          style={{ display: 'contents', background: 'none', border: 'none', padding: 0, cursor: 'pointer', width: '100%', textAlign: 'left' }}
          aria-label="Ir a histórico de vehículos"
        >
          <div className="entity--vehicle">
            <CtaHistories
              title="Vehículos"
              imageName="carnew"
            />
          </div>
        </button>
      </div>
        </>
      )}
    </div>
  );
});

TramitesSection.displayName = "TramitesSection";

export default TramitesSection;
