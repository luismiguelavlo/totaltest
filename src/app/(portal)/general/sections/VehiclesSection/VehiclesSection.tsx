import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import CardValidities from '../../../_components/card-validities/CardValidities';
import SearchBar from '../../components/SearchBar/SearchBar';
import { VehicleData, ValidityData } from '@/types/validity.types';
import { useVehicles, useUserVehicles, useAuth, useCacheChangeDetection, useProcessedVehicles } from '@/hooks';
import { buildValidityCacheKey, getCachedValidity, getPendingRequest } from '@/utils/validityCache';
import EntitySummary from '../../components/EntitySummary/EntitySummary';
import { logger } from '@/utils/logger';
import styles from './VehiclesSection.module.scss';
import AddEntitySheet from '../../components/AddEntitySheet/AddEntitySheet';

interface VehiclesSectionProps {
  onAddVehicle: () => void;
  openCreateSheet?: boolean;
  onCreateSheetHandled?: () => void;
}

const VehiclesSection: React.FC<VehiclesSectionProps> = React.memo(function VehiclesSection({
  onAddVehicle,
  openCreateSheet,
  onCreateSheetHandled,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const { vehicles, set: setVehicles } = useVehicles();
  const { loading: loadingVehicles, fetchVehicles, loadMoreVehicles, pagination } = useUserVehicles();
  const { authState, isAuthenticated, isGuestMode: isGuestModeFromAuth } = useAuth();
  const [loadingBulk, setLoadingBulk] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [sheetMode, setSheetMode] = useState<'create' | 'edit'>('create');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleData | undefined>(undefined);

  // Ref para el elemento observador de infinite scroll
  const loadMoreRef = React.useRef<HTMLDivElement>(null);
  // Ref para evitar intentos repetidos de la corrección de paginación cuando el cache devuelve justo 4 vehículos
  const loadMoreFixAttemptRef = React.useRef<number | null>(null);

  const searchParams = useSearchParams();
  const router = useRouter();
  const routerRef = React.useRef(router);

  // Verificar modo invitado desde URL y Redux para mayor confiabilidad
  const isGuestModeFromUrl = searchParams.get('mode') === 'guest';
  const isGuestMode = isGuestModeFromAuth || isGuestModeFromUrl;

  // ✨ OPTIMIZACIÓN: Refs para handlers estables (evitan recreación de funciones)
  const isGuestModeRef = React.useRef(isGuestMode);
  const isAuthenticatedRef = React.useRef(isAuthenticated);
  const fetchVehiclesRef = React.useRef(fetchVehicles);
  const hasFetchedVehiclesRef = React.useRef(false);
  const prevAuthStateRef = React.useRef<string | null>(null);

  // Mantener routerRef sincronizado para usarlo dentro de handlers memoizados
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  // Actualizar refs cuando cambian los valores (sin disparar efectos)
  useEffect(() => {
    isGuestModeRef.current = isGuestMode;
    isAuthenticatedRef.current = isAuthenticated;
    fetchVehiclesRef.current = fetchVehicles;
  }, [isGuestMode, isAuthenticated, fetchVehicles]);

  // ✅ OPTIMIZADO: Cargar vehículos solo una vez cuando se cumplen las condiciones
  // Usa refs para evitar dependencias innecesarias y re-ejecuciones
  // Similar a TramitesSection: solo carga cuando authState cambia a 'authenticated' por primera vez
  useEffect(() => {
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
      hasFetchedVehiclesRef.current = true;
      const fetchPromise = fetchVehiclesRef.current();

      // fetchVehicles puede retornar undefined en algunos casos (cache, modo invitado)
      if (fetchPromise instanceof Promise) {
        fetchPromise.catch((_error) => {
          // Error en la carga, permitir reintento
          hasFetchedVehiclesRef.current = false;
        });
      }
    }
  }, [authState, vehicles.length]); // Solo depende de authState y vehicles.length

  // ✅ FIX: Si al cargar desde cache tenemos exactamente 4 vehículos (límite de página) y hasNext viene en false,
  // intentamos una vez cargar la siguiente página para corregir la paginación.
  useEffect(() => {
    const canAttemptFix =
      !isGuestMode &&
      isAuthenticated &&
      vehicles.length === 4 &&
      !pagination.hasNext &&
      !pagination.isLoadingMore &&
      !loadingVehicles;

    // Evitar bucles: solo intentamos si el length actual no fue intentado antes
    if (canAttemptFix && loadMoreFixAttemptRef.current !== vehicles.length) {
      loadMoreFixAttemptRef.current = vehicles.length;
      loadMoreVehicles();
    }

    // Si la paginación indica que sí hay más, limpiar el intento para futuros cambios de longitud
    if (pagination.hasNext) {
      loadMoreFixAttemptRef.current = null;
    }
  }, [
    isGuestMode,
    isAuthenticated,
    vehicles.length,
    pagination.hasNext,
    pagination.isLoadingMore,
    loadingVehicles,
    loadMoreVehicles,
  ]);

  // ✨ OPTIMIZADO: Usar hook personalizado para detectar cambios en el cache
  // El hook encapsula toda la lógica de detección y solo actualiza Redux cuando hay cambios reales
  const updateVehiclesIfCacheChanged = useCacheChangeDetection(vehicles, isGuestMode, isAuthenticated);

  useEffect(() => {
    updateVehiclesIfCacheChanged(setVehicles);
  }, [updateVehiclesIfCacheChanged, setVehicles]);

  const filteredVehicles = useMemo(() => {
    const base = vehicles;

    if (!searchQuery) return base;
    const filtered = base.filter((vehicle) => vehicle.plate.toLowerCase().includes(searchQuery.toLowerCase()));

    return filtered;
  }, [searchQuery, vehicles]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleClear = () => {
    setSearchQuery('');
  };

  useEffect(() => {
    if (!openCreateSheet || isGuestMode) {
      return;
    }

    setSelectedVehicle(undefined);
    setSheetMode('create');
    setShowAdd(true);
    onCreateSheetHandled?.();
  }, [openCreateSheet, isGuestMode, onCreateSheetHandled]);

  const handleHideSheet = () => {
    setShowAdd(false);
  };

  // Helper: Crear handler para abrir settings de vehículo
  const createVehicleSettingsHandler = React.useCallback(() => {
    return (v: unknown) => {
      setSelectedVehicle(v as VehicleData);
      setSheetMode('edit');
      setShowAdd(true);
    };
  }, []);

  // ✨ Estado para forzar re-render cuando se actualiza el cache de valididades
  const [cacheUpdateTrigger, setCacheUpdateTrigger] = React.useState(0);

  // ✨ Escuchar eventos de actualización del cache para forzar re-evaluación de useProcessedVehicles
  useEffect(() => {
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
  // Similar a TramitesSection: procesa vehículos filtrados en lugar de todos
  const processedVehicles = useProcessedVehicles(filteredVehicles, cacheUpdateTrigger);

  // ✨ Infinite Scroll: Observar cuando el usuario llega al final de la lista
  // Solo activar si no hay búsqueda activa (si hay búsqueda, estamos filtrando vehículos ya cargados)
  useEffect(() => {
    if (
      isGuestMode ||
      !isAuthenticated ||
      !pagination.hasNext ||
      pagination.isLoadingMore ||
      searchQuery.trim().length > 0 // ✨ Desactivar infinite scroll si hay búsqueda activa
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && pagination.hasNext && !pagination.isLoadingMore && !searchQuery.trim()) {
          loadMoreVehicles();
        }
      },
      {
        root: null,
        rootMargin: '100px', // Cargar cuando esté a 100px del final
        threshold: 0.1,
      }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [pagination, isGuestMode, isAuthenticated, loadMoreVehicles, searchQuery]);

  // Helper function: Navigate to validity detail page
  const navigateToValidityDetail = useCallback((vehicleId: string, validityId: string, title: string) => {
    const encodedTitle = encodeURIComponent(title);
    const encodedVehicleId = encodeURIComponent(vehicleId);
    const encodedValidityId = encodeURIComponent(validityId);
    const href = `/general/validities/detail?title=${encodedTitle}&entity=vehicle&id=${encodedVehicleId}&validityId=${encodedValidityId}`;

    try {
      routerRef.current.push(href);
    } catch (error) {
      logger.error('Error al navegar a detalle de validez', error as Error, {
        component: 'VehiclesSection',
        action: 'navigateToValidityDetail',
        vehicleId,
        validityId,
        title,
      });
    }
  }, []);

  // Helper function: Create click handler for validity
  const createValidityClickHandler = useCallback(
    (vehicleId: string, validityId: string, title: string) => {
      return () => {
        navigateToValidityDetail(vehicleId, validityId, title);
      };
    },
    [navigateToValidityDetail]
  );

  // Helper function: Create keyDown handler for validity
  const createValidityKeyDownHandler = useCallback(
    (vehicleId: string, validityId: string, title: string) => {
      return (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateToValidityDetail(vehicleId, validityId, title);
        }
      };
    },
    [navigateToValidityDetail]
  );

  // ✨ OPTIMIZADO: Mapa memoizado de handlers para valididades de vehículos
  // Evita recrear handlers en cada render, mejorando el rendimiento
  // ✅ FIX: Ahora processedVehicles ya está definido
  const vehicleValidityHandlers = useMemo(() => {
    const clickHandlers = new Map<string, () => void>();
    const keyDownHandlers = new Map<string, (e: React.KeyboardEvent<HTMLButtonElement>) => void>();

    processedVehicles.forEach((vehicle) => {
      vehicle.validities.forEach((validity: ValidityData) => {
        const key = `${vehicle.id}:${validity.id}:${validity.title}`;

        if (!clickHandlers.has(key)) {
          clickHandlers.set(key, createValidityClickHandler(vehicle.id, validity.id, validity.title));
        }

        if (!keyDownHandlers.has(key)) {
          keyDownHandlers.set(key, createValidityKeyDownHandler(vehicle.id, validity.id, validity.title));
        }
      });
    });

    return { clickHandlers, keyDownHandlers };
  }, [processedVehicles, createValidityClickHandler, createValidityKeyDownHandler]);

  // Helper: Verificar si un vehículo está cargando (especialmente "Tran. Municipal")
  const isVehicleLoading = React.useCallback((vehicle: VehicleData): boolean => {
    // Si no tiene "Tran. Municipal", no necesita carga adicional
    const hasTranMunicipal = (vehicle.validities ?? []).some((v: ValidityData) => v.title === 'Tran. Municipal');
    if (!hasTranMunicipal) {
      return false;
    }

    // Verificar si tiene cache válido o request pendiente
    const cacheKey = buildValidityCacheKey({
      plate: vehicle.plate,
      department: vehicle.meta?.department,
      title: 'Tran. Municipal',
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
  // ✨ OPTIMIZADO: Memoizado con useCallback para evitar recreación en cada render
  const renderVehicleSkeletonCard = React.useCallback(
    (ariaLabel: string, plate?: string) => (
      <div className="entity--vehicle">
        <div className={styles.skeletonCard} aria-busy="true" aria-live="polite" aria-label={ariaLabel}>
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
    ),
    []
  );

  // Helper: Renderizar contenido de la lista de vehículos
  const renderVehiclesListContent = () => {
    // ✨ Caso 1: Cargando lista inicial (no hay vehículos aún)
    if (loadingVehicles && filteredVehicles.length === 0) {
      return (
        <>
          {renderVehicleSkeletonCard('Cargando vehículos')}
          {renderVehicleSkeletonCard('Cargando vehículos')}
        </>
      );
    }

    // ✨ Caso 2: No hay vehículos y no está cargando
    if (filteredVehicles.length === 0 && !loadingVehicles && !loadingBulk) {
      return (
        <output className={styles.emptyState} aria-live="polite">
          <img src="/imgs/carnewv2.svg" alt="Sin vehículos" className={styles.emptyImage} />
          <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
            <span>No tienes vehículos añadidas</span>
          </div>
        </output>
      );
    }

    // ✨ Caso 3: Hay vehículos - mostrar cada uno según su estado individual
    // Mostrar vehículos reales para los que ya terminaron de cargar
    // Mostrar skeletons solo para los que aún están cargando
    return (
      <>
        {loadingBulk && renderVehicleSkeletonCard('Creando vehículo, por favor espera')}

        {/* ✨ OPTIMIZADO: Usar vehículos con valididades pre-procesadas */}
        {/* Lista de vehículos existentes - mostrar cada uno según su estado */}
        {processedVehicles.map((vehicle) => {
          const isLoading = isVehicleLoading(vehicle);

          if (isLoading) {
            // Mostrar skeleton para este vehículo específico
            // renderVehicleSkeletonCard ya retorna el div con entity--vehicle
            return (
              <React.Fragment key={vehicle.id}>
                {renderVehicleSkeletonCard(`Cargando vehículo ${vehicle.plate}`, vehicle.plate)}
              </React.Fragment>
            );
          }

          // Mostrar vehículo real
          return (
            <div key={vehicle.id} className="entity--vehicle">
              <CardValidities>
                <CardValidities.VehiclesHeader
                  vehicle={vehicle}
                  variant="lista"
                  onOpenSettings={isGuestMode ? undefined : createVehicleSettingsHandler()}
                />
                <EntitySummary.Vehicle vehicle={vehicle} />
                <CardValidities.Validities>
                  {vehicle.validities.map((processedValidity) => {
                    // ✨ OPTIMIZADO: Usar handlers del mapa memoizado
                    const handlerKey = `${vehicle.id}:${processedValidity.id}:${processedValidity.title}`;
                    const clickHandler = vehicleValidityHandlers.clickHandlers.get(handlerKey);
                    const keyDownHandler = vehicleValidityHandlers.keyDownHandlers.get(handlerKey);

                    return (
                      <button
                        key={processedValidity.id}
                        type="button"
                        onClick={clickHandler}
                        onKeyDown={keyDownHandler}
                        style={{
                          display: 'contents',
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'left',
                        }}
                        aria-label={`Ver detalles de ${processedValidity.title}`}
                      >
                        <CardValidities.Validities.Validity
                          title={processedValidity.title}
                          date={processedValidity.date}
                          status={processedValidity.status}
                          type="vehicle"
                        />
                      </button>
                    );
                  })}
                </CardValidities.Validities>
              </CardValidities>
            </div>
          );
        })}

        {/* ✨ Infinite Scroll: Elemento observador para cargar más vehículos */}
        {/* Solo mostrar si no hay búsqueda activa (la búsqueda filtra vehículos ya cargados) */}
        {!isGuestMode && isAuthenticated && pagination.hasNext && !searchQuery.trim() && (
          <div
            ref={loadMoreRef}
            className={styles.loadMoreTrigger}
            aria-label="Cargando más vehículos"
            aria-live="polite"
          >
            {pagination.isLoadingMore && (
              <>
                {renderVehicleSkeletonCard('Cargando más vehículos')}
                {renderVehicleSkeletonCard('Cargando más vehículos')}
              </>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <div className={`entity--vehicle ${styles.section}`}>
      {/* Header con search y botón añadir */}
      <div className={styles.sectionHeader}>
        <SearchBar
          placeholder="Placa del vehículo"
          value={searchQuery}
          onChange={setSearchQuery}
          onSearch={handleSearch}
          onClear={handleClear}
          onAdd={
            isGuestMode
              ? undefined
              : () => {
                  setSelectedVehicle(undefined);
                  setSheetMode('create');
                  setShowAdd(true);
                }
          }
          addLabel={isGuestMode ? undefined : 'Añadir'}
        />
      </div>

      {/* Lista de vehículos */}
      <div className={styles.vehiclesList}>{renderVehiclesListContent()}</div>
      <AddEntitySheet
        type="vehicle"
        visible={showAdd}
        onHide={handleHideSheet}
        mode={sheetMode}
        initialVehicle={selectedVehicle}
        onLoadingChange={setLoadingBulk}
      />
    </div>
  );
});

VehiclesSection.displayName = 'VehiclesSection';

export default VehiclesSection;
