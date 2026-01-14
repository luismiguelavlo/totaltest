/**
 * Hook para manejar el estado del formulario de vehículos efímeros
 * 
 * Encapsula todos los estados relacionados con el formulario de agregar
 * vehículos efímeros, incluyendo inputs, diálogos y datos pendientes.
 * 
 * @module hooks/useEphemeralVehicleForm
 */

import { useState, useCallback, useRef } from 'react';
import { CreateVehicleInput } from '@/core/entities/vehicle.entity';
import { Municipality } from '@/core/entities/location.entity';

/**
 * Retorno del hook useEphemeralVehicleForm
 */
export interface UseEphemeralVehicleFormReturn {
  // Estados de inputs
  plateInput: string;
  setPlateInput: React.Dispatch<React.SetStateAction<string>>;
  municipality: string | null;
  setMunicipality: React.Dispatch<React.SetStateAction<string | null>>;
  
  // Estados de loading
  isLoadingVehicleInfo: boolean;
  setIsLoadingVehicleInfo: React.Dispatch<React.SetStateAction<boolean>>;
  isProcessingRef: React.MutableRefObject<boolean>;
  
  // Estados de diálogos
  showConfirmDialog: boolean;
  setShowConfirmDialog: React.Dispatch<React.SetStateAction<boolean>>;
  showNoMatchesDialog: boolean;
  setShowNoMatchesDialog: React.Dispatch<React.SetStateAction<boolean>>;
  
  // Estados de datos pendientes
  pendingVehicleInputs: CreateVehicleInput[] | null;
  setPendingVehicleInputs: React.Dispatch<React.SetStateAction<CreateVehicleInput[] | null>>;
  ownerDocumentSuffix: string;
  setOwnerDocumentSuffix: React.Dispatch<React.SetStateAction<string>>;
  currentPlate: string;
  setCurrentPlate: React.Dispatch<React.SetStateAction<string>>;
  saveToGarage: boolean;
  setSaveToGarage: React.Dispatch<React.SetStateAction<boolean>>;
  
  // Estados de ubicación
  municipalitiesMap: Map<number, Municipality[]>;
  setMunicipalitiesMap: React.Dispatch<React.SetStateAction<Map<number, Municipality[]>>>;
  pendingDepartmentName: string;
  setPendingDepartmentName: React.Dispatch<React.SetStateAction<string>>;
  pendingMunicipalityName: string;
  setPendingMunicipalityName: React.Dispatch<React.SetStateAction<string>>;
  
  // Handlers
  handlePlateInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleMunicipalityChange: (municipality: string | null) => void;
  clearFormState: () => void;
}

/**
 * Hook para manejar el estado del formulario de vehículos efímeros
 * 
 * Proporciona todos los estados y handlers necesarios para el formulario
 * de agregar vehículos efímeros, incluyendo validación, loading y diálogos.
 * 
 * @param filterPlateInput - Función para filtrar el input de placa (de usePlateValidation)
 * @returns Objeto con todos los estados y handlers del formulario
 * 
 * @example
 * ```typescript
 * const { filterPlateInput } = usePlateValidation();
 * const formState = useEphemeralVehicleForm(filterPlateInput);
 * 
 * // Usar en el componente
 * <Input
 *   value={formState.plateInput}
 *   onChange={formState.handlePlateInputChange}
 * />
 * ```
 */
export const useEphemeralVehicleForm = (
  filterPlateInput: (value: string) => string
): UseEphemeralVehicleFormReturn => {
  // Estados de inputs
  const [plateInput, setPlateInput] = useState('');
  const [municipality, setMunicipality] = useState<string | null>(null);
  
  // Estados de loading
  const [isLoadingVehicleInfo, setIsLoadingVehicleInfo] = useState(false);
  const isProcessingRef = useRef(false);
  
  // Estados de diálogos
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showNoMatchesDialog, setShowNoMatchesDialog] = useState(false);
  
  // Estados de datos pendientes
  const [pendingVehicleInputs, setPendingVehicleInputs] = useState<CreateVehicleInput[] | null>(null);
  const [ownerDocumentSuffix, setOwnerDocumentSuffix] = useState<string>('***');
  const [currentPlate, setCurrentPlate] = useState<string>('');
  const [saveToGarage, setSaveToGarage] = useState(false);
  
  // Estados de ubicación
  const [municipalitiesMap, setMunicipalitiesMap] = useState<Map<number, Municipality[]>>(new Map());
  const [pendingDepartmentName, setPendingDepartmentName] = useState<string>('');
  const [pendingMunicipalityName, setPendingMunicipalityName] = useState<string>('');
  
  /**
   * Handler para cambios en el input de placa.
   * Filtra automáticamente caracteres no permitidos.
   */
  const handlePlateInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const filteredValue = filterPlateInput(event.target.value);
      setPlateInput(filteredValue);
    },
    [filterPlateInput]
  );
  
  /**
   * Handler para cambios en el selector de municipio.
   */
  const handleMunicipalityChange = useCallback((municipalityValue: string | null) => {
    setMunicipality(municipalityValue);
  }, []);
  
  /**
   * Limpia todos los estados del formulario.
   * Útil para resetear después de agregar un vehículo o cancelar.
   */
  const clearFormState = useCallback(() => {
    isProcessingRef.current = false;
    setIsLoadingVehicleInfo(false);
    setPendingVehicleInputs(null);
    setCurrentPlate('');
    setPlateInput('');
    setMunicipality(null);
    setSaveToGarage(false);
    setPendingDepartmentName('');
    setPendingMunicipalityName('');
  }, []);
  
  return {
    // Estados de inputs
    plateInput,
    setPlateInput,
    municipality,
    setMunicipality,
    
    // Estados de loading
    isLoadingVehicleInfo,
    setIsLoadingVehicleInfo,
    isProcessingRef,
    
    // Estados de diálogos
    showConfirmDialog,
    setShowConfirmDialog,
    showNoMatchesDialog,
    setShowNoMatchesDialog,
    
    // Estados de datos pendientes
    pendingVehicleInputs,
    setPendingVehicleInputs,
    ownerDocumentSuffix,
    setOwnerDocumentSuffix,
    currentPlate,
    setCurrentPlate,
    saveToGarage,
    setSaveToGarage,
    
    // Estados de ubicación
    municipalitiesMap,
    setMunicipalitiesMap,
    pendingDepartmentName,
    setPendingDepartmentName,
    pendingMunicipalityName,
    setPendingMunicipalityName,
    
    // Handlers
    handlePlateInputChange,
    handleMunicipalityChange,
    clearFormState,
  };
};

