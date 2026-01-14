import { VehicleData, PropertyData } from "@/types/validity.types";

export type AddEntityType = "vehicle" | "property";
export type SheetMode = 'create' | 'edit';

export interface AddEntitySheetProps {
  type: AddEntityType;
  visible: boolean;
  onHide: () => void;
  onConfirm?: (entity: VehicleData | PropertyData, persisted: boolean) => void;
  confirmLabel?: string;
  cancelLabel?: string;
  mode?: SheetMode;
  initialVehicle?: VehicleData;
  initialProperty?: PropertyData;
  // Modo especial solo para vehicle-payments
  origin?: 'vehicle-payments' | 'default';
  onToggleChange?: (checked: boolean) => void;
  // Callback para refrescar la lista después de crear una propiedad en el backend
  onPropertyCreated?: () => void;
  // Callback para refrescar la lista después de actualizar una propiedad en el backend
  onPropertyUpdated?: () => void;
  // Callback para refrescar la lista después de eliminar una propiedad en el backend
  onPropertyDeleted?: () => void;
  // Callback para comunicar el estado de loading cuando se crea un vehículo
  onLoadingChange?: (loading: boolean) => void;
}
