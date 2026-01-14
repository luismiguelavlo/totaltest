import React, { useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import CardValidities from "../../../_components/card-validities/CardValidities";
import SearchBar from "../../components/SearchBar/SearchBar";
import { PropertyData, ValidityData } from "@/types/validity.types";
// Migrado a servicios reales
import { useImmovables, usePropertyIcons } from "@/hooks";
import { useToast } from "@/contexts/ToastProvider";
import { computeDays, shouldShowWarning } from "@/utils/validities";
import { getCachedImmovables } from "@/utils/entitiesCache";
import styles from "./PropertiesSection.module.scss";
import AddEntitySheet from "../../components/AddEntitySheet/AddEntitySheet";
import EntitySummary from "../../components/EntitySummary/EntitySummary";

interface PropertiesSectionProps {
  onAddProperty?: () => void;
  openCreateSheet?: boolean;
  onCreateSheetHandled?: () => void;
}

// ===== COMPONENTES EXTRAÍDOS PARA REDUCIR ANIDACIÓN =====

interface ValidityButtonProps {
  validity: ValidityData;
  propertyId: string;
  onOpenDetail: (propertyId: string, validityId: string, title: string) => void;
}

/**
 * Botón de validez extraído para reducir niveles de anidación
 * ✨ OPTIMIZADO: Memoizado con comparación personalizada para evitar re-renders innecesarios
 */
const ValidityButton: React.FC<ValidityButtonProps> = React.memo(({ validity, propertyId, onOpenDetail }) => {
  const handleClick = React.useCallback(() => {
    onOpenDetail(propertyId, validity.id, validity.title);
  }, [propertyId, validity.id, validity.title, onOpenDetail]);

  const handleKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenDetail(propertyId, validity.id, validity.title);
    }
  }, [propertyId, validity.id, validity.title, onOpenDetail]);

  return (
    <button
      type="button"
      className={styles.validityButton}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Ver detalles de ${validity.title}`}
    >
      <CardValidities.Validities.Validity
        title={validity.title}
        date={validity.date}
        status={validity.status}
        type="property"
      />
    </button>
  );
}, (prevProps, nextProps) => {
  // Comparación personalizada: solo re-renderizar si cambian datos relevantes
  return (
    prevProps.validity.id === nextProps.validity.id &&
    prevProps.validity.status === nextProps.validity.status &&
    prevProps.validity.date === nextProps.validity.date &&
    prevProps.validity.title === nextProps.validity.title &&
    prevProps.propertyId === nextProps.propertyId
  );
});

ValidityButton.displayName = 'ValidityButton';

interface PropertyCardProps {
  property: PropertyData;
  onOpenDetail: (propertyId: string, validityId: string, title: string) => void;
  onOpenSettings: (property: PropertyData) => void;
}

/**
 * Tarjeta de propiedad extraída para reducir niveles de anidación
 * ✨ OPTIMIZADO: Memoizado con comparación personalizada para evitar re-renders innecesarios
 */
const PropertyCard: React.FC<PropertyCardProps> = React.memo(({ property, onOpenDetail, onOpenSettings }) => {
  const handleOpenSettings = React.useCallback((p: unknown) => {
    onOpenSettings(p as PropertyData);
  }, [onOpenSettings]);

  return (
    <CardValidities>
      <CardValidities.PropertyHeader 
        property={property} 
        variant="lista" 
        onOpenSettings={handleOpenSettings} 
      />
      <EntitySummary.Property property={property} />
      <CardValidities.Validities>
        {property.validities.map((validity: ValidityData) => (
          <ValidityButton
            key={validity.id}
            validity={validity}
            propertyId={property.id}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </CardValidities.Validities>
    </CardValidities>
  );
}, (prevProps, nextProps) => {
  // Comparación personalizada: solo re-renderizar si cambian datos relevantes
  if (prevProps.property.id !== nextProps.property.id) return false;
  if (prevProps.property.propertyName !== nextProps.property.propertyName) return false;
  if (prevProps.property.image !== nextProps.property.image) return false;
  
  // Comparar valididades: solo re-renderizar si cambia cantidad o datos relevantes
  if (prevProps.property.validities.length !== nextProps.property.validities.length) return false;
  
  // Comparar cada validez
  for (let i = 0; i < prevProps.property.validities.length; i++) {
    const prevValidity = prevProps.property.validities[i];
    const nextValidity = nextProps.property.validities[i];
    
    if (
      prevValidity.id !== nextValidity.id ||
      prevValidity.status !== nextValidity.status ||
      prevValidity.date !== nextValidity.date ||
      prevValidity.title !== nextValidity.title
    ) {
      return false;
    }
  }
  
  // Si llegamos aquí, las props son iguales, no re-renderizar
  return true;
});

PropertyCard.displayName = 'PropertyCard';

// Helper: Construir diccionario de serviceType por ID
const buildServiceTypeNameById = (immovables: any[]): Record<string, string> => {
  const serviceTypeNameById: Record<string, string> = {};
  immovables.forEach((imm) => {
    (imm.reminders ?? []).forEach((rem: any) => {
      const remWithServiceType = rem as { serviceType?: { id: string; name: string } };
      const st = remWithServiceType.serviceType;
      if (st?.id && st?.name && !serviceTypeNameById[st.id]) {
        serviceTypeNameById[st.id] = st.name;
      }
    });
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
  const dateISO = r.dueDate ? r.dueDate.toISOString() : '';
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

const PropertiesSection: React.FC<PropertiesSectionProps> = React.memo(function PropertiesSection({
  onAddProperty,
  openCreateSheet,
  onCreateSheetHandled,
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const { items: immovables, loading, error, fetch } = useImmovables();
  const { getIcon } = usePropertyIcons();
  const toast = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [sheetMode, setSheetMode] = useState<'create' | 'edit'>('create');
  const [selectedProperty, setSelectedProperty] = useState<PropertyData | undefined>(undefined);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Helper: Mapear immovable a propiedad
  const mapImmovableToProperty = useCallback((i: any, serviceTypeNameById: Record<string, string>) => {
    const mappedValidities = (i.reminders ?? []).map((r: any) => 
      mapReminderToValidity(r, serviceTypeNameById)
    );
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
  }, [getIcon]);

  const filteredProperties = useMemo(() => {
    const serviceTypeNameById = buildServiceTypeNameById(immovables);
    const base = immovables.map((i) => mapImmovableToProperty(i, serviceTypeNameById));
    
    if (!searchQuery) {
      return base;
    }
    
    return base.filter(property =>
      property.propertyName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, immovables, mapImmovableToProperty]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleClear = () => {
    setSearchQuery("");
  };
  
  // ✨ Cargar propiedades al montar el componente si no hay propiedades
  useEffect(() => {
    // Verificar cache antes de decidir si cargar
    const cachedImmovables = getCachedImmovables();
    const hasCache = cachedImmovables !== null;
    
    // Si hay cache, marcar como no inicial (ya se cargó antes)
    if (hasCache) {
      setIsInitialLoad(false);
      return;
    }
    
    // Si no hay propiedades y no hay cache, intentar cargarlas
    if (immovables.length === 0 && isInitialLoad) {
      fetch();
      // Dar un pequeño delay para que el cache se verifique antes de ocultar el skeleton
      const timer = setTimeout(() => {
        setIsInitialLoad(false);
      }, 100);
      return () => clearTimeout(timer);
    } else if (immovables.length > 0) {
      // Si ya hay propiedades, marcar como no inicial
      setIsInitialLoad(false);
    }
  }, [immovables.length, isInitialLoad, fetch]);

  // Mostrar error si existe
  useEffect(() => {
    if (error) {
      toast.show({
        severity: "error",
        summary: "Error al cargar propiedades",
        detail: error,
        life: 5000,
      });
      // Si hay error, marcar como no inicial para no seguir intentando
      setIsInitialLoad(false);
    }
  }, [error, toast]);
  useEffect(() => {
    if (!openCreateSheet) {
      return;
    }
      setSelectedProperty(undefined);
    setSheetMode("create");
      setShowAdd(true);
    onCreateSheetHandled?.();
  }, [openCreateSheet, onCreateSheetHandled]);

  const handleHideSheet = () => {
    setShowAdd(false);
  };
  const handleOpenDetail = (propertyId: string, validityId: string, title: string) => {
    const t = encodeURIComponent(title);
    router.push(`/general/validities/detail?title=${t}&entity=property&id=${encodeURIComponent(propertyId)}&validityId=${encodeURIComponent(validityId)}`);
  };

  // Handler: Abrir configuración de propiedad
  const handleOpenSettings = useCallback((property: PropertyData) => {
    setSelectedProperty(property);
    setSheetMode('edit');
    setShowAdd(true);
  }, []);

  // Helper: Renderizar skeleton de card de propiedad
  // ✨ OPTIMIZADO: Memoizado con useCallback para evitar recreación en cada render
  const renderPropertySkeletonCard = React.useCallback((ariaLabel: string) => (
    <div className="entity--property">
      <div
        className={styles.skeletonCard}
        aria-busy="true"
        aria-live="polite"
        aria-label={ariaLabel}
      >
        {/* Header */}
        <div className={styles.skeletonHeader} />
        
        {/* Detalles de la propiedad - 3 líneas */}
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
  ), []);

  // Helper: Renderizar lista de propiedades
  const renderPropertiesList = React.useCallback(() => {
    // ✨ Verificar cache para saber si ya se intentó cargar
    // Si hay cache (incluso vacío), significa que ya se intentó cargar y no hay items
    const cachedImmovables = getCachedImmovables();
    const hasCache = cachedImmovables !== null;
    const hasEmptyCache = hasCache && cachedImmovables.length === 0;
    
    // ✨ NO mostrar skeleton si:
    // 1. Ya hay cache vacío (significa que ya se intentó cargar y no hay items)
    if (hasEmptyCache) {
      // Mostrar estado vacío directamente
      return (
        <output className={styles.emptyState} aria-live="polite">
          <Image 
            src="/imgs/housenewv2.svg" 
            alt="Sin propiedades" 
            width={200}
            height={200}
            className={styles.emptyImage}
            loading="lazy"
          />
          <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
            <span>No tienes propiedades añadidas</span>
          </div>
        </output>
      );
    }
    
    // ✨ Solo mostrar skeleton si está cargando Y no hay cache (primera carga)
    const shouldShowSkeleton = loading && immovables.length === 0 && !hasCache;
    
    if (shouldShowSkeleton) {
      return (
        <>
          {renderPropertySkeletonCard("Cargando propiedades")}
          {renderPropertySkeletonCard("Cargando propiedades")}
        </>
      );
    }

    if (filteredProperties.length === 0) {
      return (
        <output className={styles.emptyState} aria-live="polite">
          <Image 
            src="/imgs/housenewv2.svg" 
            alt="Sin propiedades" 
            width={200}
            height={200}
            className={styles.emptyImage}
            loading="lazy"
          />
          <div className={`${styles.emptyTitle} emptyTitle`} aria-live="polite">
            <span>No tienes propiedades añadidas</span>
          </div>
        </output>
      );
    }

    return filteredProperties.map((property) => (
      <PropertyCard
        key={property.id}
        property={property}
        onOpenDetail={handleOpenDetail}
        onOpenSettings={handleOpenSettings}
      />
    ));
  }, [loading, immovables.length, filteredProperties, handleOpenDetail, handleOpenSettings]);

  return (
    <div className={`entity--property ${styles.section}`}>
      {/* Header con search y botón añadir */}
      <div className={styles.sectionHeader}>
        <SearchBar
          placeholder="Distintivo, dirección, municipio, departamento"
          value={searchQuery}
          onChange={setSearchQuery}
          onSearch={handleSearch}
          onClear={handleClear}
          onAdd={() => { setSelectedProperty(undefined); setSheetMode('create'); setShowAdd(true); }}
          addLabel="Añadir"
        />
      </div>

      {/* Lista de propiedades */}
      <div className={styles.propertiesList}>
        {renderPropertiesList()}
      </div>
      <AddEntitySheet 
        type="property" 
        visible={showAdd} 
        onHide={handleHideSheet} 
        mode={sheetMode} 
        initialProperty={selectedProperty}
        onPropertyCreated={() => {
          // Refrescar la lista después de crear una propiedad
          fetch();
        }}
        onPropertyUpdated={() => {
          // Refrescar inmediatamente al actualizar
          fetch();
        }}
        onPropertyDeleted={() => {
          // Refrescar inmediatamente al eliminar
          fetch();
        }}
      />
    </div>
  );
});

PropertiesSection.displayName = "PropertiesSection";

export default PropertiesSection;
