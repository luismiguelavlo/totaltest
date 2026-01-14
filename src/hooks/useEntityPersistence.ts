import { useVehicles, useProperties } from "@/hooks";
import { VehicleData, PropertyData } from "@/types/validity.types";
import { PropertyIcon } from "@/app/(portal)/general/components/AddEntitySheet/components/EntityIconSelector/icons";
import { buildDefaultVehicleValidities, buildDefaultPropertyValidities } from "@/utils/validityBuilder";

// Helper para obtener la ruta del icono (soporta tanto string[] como PropertyIcon[])
const getIconSrc = (icon: string | PropertyIcon): string => {
  return typeof icon === 'string' ? icon : icon.icon;
};

// ===== INTERFACES PARA OPCIONES =====

interface PersistVehicleOptions {
  values: any;
  selectedIdx: number | null;
  icons: string[];
  mode: 'create' | 'edit';
  initialVehicle?: VehicleData;
  origin?: 'vehicle-payments' | 'default';
  shouldSaveToGarage?: boolean;
  onConfirm?: (entity: VehicleData | PropertyData, persisted: boolean) => void;
}

interface PersistPropertyOptions {
  values: any;
  selectedIdx: number | null;
  icons: string[] | PropertyIcon[];
  mode: 'create' | 'edit';
  initialProperty?: PropertyData;
  origin?: 'vehicle-payments' | 'default';
  shouldSaveToGarage?: boolean;
  onConfirm?: (entity: VehicleData | PropertyData, persisted: boolean) => void;
}

export const useEntityPersistence = () => {
  const { add: addVehicle, update: updateVehicle, remove: removeVehicle } = useVehicles();
  const { add: addProperty, update: updateProperty, remove: removeProperty } = useProperties();

  const persistVehicle = (options: PersistVehicleOptions) => {
    const { values, selectedIdx, icons, mode, initialVehicle, origin, shouldSaveToGarage, onConfirm } = options;
    if (mode === 'edit' && initialVehicle) {
      const updated: VehicleData = {
        ...initialVehicle,
        plate: values.plate,
        image: icons[selectedIdx ?? 0],
        meta: { ...(initialVehicle.meta ?? {}), department: values.department }
      };
      updateVehicle(updated);
      onConfirm?.(updated, true);
    } else {
      const newVehicle: VehicleData = {
        id: `${Date.now()}`,
        type: values.docType ?? "car",
        image: icons[selectedIdx ?? 0],
        plate: values.plate,
        validities: buildDefaultVehicleValidities(),
        meta: { 
          department: values.department ?? "", 
          city: values.municipality ?? "" 
        },
      };
      if (origin === 'vehicle-payments' && !shouldSaveToGarage) {
        // No persistir en Redux; devolver entidad efímera
        onConfirm?.(newVehicle, false);
        return;
      }
      addVehicle(newVehicle);
      onConfirm?.(newVehicle, true);
    }
  };

  const persistProperty = (options: PersistPropertyOptions) => {
    const { values, selectedIdx, icons, mode, initialProperty, origin, shouldSaveToGarage, onConfirm } = options;
    const selectedIcon = icons[selectedIdx ?? 0];
    const iconSrc = getIconSrc(selectedIcon);
    
    if (mode === 'edit' && initialProperty) {
      const updated: PropertyData = {
        ...initialProperty,
        propertyName: values.nickname,
        image: iconSrc,
        meta: { ...(initialProperty.meta ?? {}), department: values.department, city: values.city, address: values.address }
      };
      updateProperty(updated);
      onConfirm?.(updated, true);
    } else {
      const newProperty: PropertyData = {
        id: `${Date.now()}`,
        propertyName: values.nickname,
        image: iconSrc,
        validities: buildDefaultPropertyValidities(),
        meta: { department: values.department, city: values.city, address: values.address },
      };
      if (origin === 'vehicle-payments' && !shouldSaveToGarage) {
        onConfirm?.(newProperty, false);
        return;
      }
      addProperty(newProperty);
      onConfirm?.(newProperty, true);
    }
  };

  return {
    persistVehicle,
    persistProperty,
    removeVehicle,
    removeProperty
  };
};
