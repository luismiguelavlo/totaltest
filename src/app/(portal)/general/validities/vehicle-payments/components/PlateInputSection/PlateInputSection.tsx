"use client";

import React, { useMemo } from "react";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "@/app/(auth)/_components/shared/dropdownStyles";
import styles from "../../page.module.scss";

// ============================================================================
// TYPES
// ============================================================================

interface PlateInputSectionProps {
  /** Valor actual del input de placa */
  plateInput: string;
  /** Handler para cambios en el input */
  onPlateInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  /** Municipio seleccionado */
  municipality: string | null;
  /** Handler para cambio de municipio */
  onMunicipalityChange: (municipality: string | null) => void;
  /** Handler para click en botón de añadir */
  onAddPlateClick: () => void;
  /** Si está cargando información del vehículo */
  isLoading: boolean;
}

// ============================================================================
// HELPERS
// ============================================================================

// Función template para el dropdown (no un componente React)
const DropdownItemTemplate = (option: { label: string; value: string }) => (
  <div style={DROPDOWN_ITEM_STYLE}>{option.label}</div>
);

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Sección de input para añadir placas de vehículos.
 */
const PlateInputSection: React.FC<PlateInputSectionProps> = ({
  plateInput,
  onPlateInputChange,
  municipality,
  onMunicipalityChange,
  onAddPlateClick,
  isLoading,
}) => {
  // Opciones de municipios para vehículos (igual que en AddEntitySheet)
  const municipalityOptions = useMemo(
    () => [
      { label: "Bucaramanga", value: "Bucaramanga" },
      { label: "Girón", value: "Girón" },
      { label: "Floridablanca", value: "Floridablanca" },
      { label: "Barrancabermeja", value: "Barrancabermeja" },
    ],
    []
  );

  return (
    <>
      <p className={`${styles.subtitle} subtitle`}>
        Ingresa las placas de tus vehículos a pagar
      </p>
      <div className={styles.addPlateRow}>
        <InputText
          value={plateInput}
          onChange={onPlateInputChange}
          placeholder="Placa de vehículo"
          className={`p-inputtext ${styles.addPlateInput}`}
          aria-label="Ingresa la placa del vehículo"
          maxLength={6}
          disabled={isLoading}
        />
        <Dropdown
          value={municipality}
          options={municipalityOptions}
          onChange={(e) => onMunicipalityChange(e.value)}
          placeholder="Municipio"
          className={`p-dropdown ${styles.municipalityDropdown}`}
          disabled={isLoading}
          itemTemplate={DropdownItemTemplate}
          panelStyle={DROPDOWN_PANEL_STYLE}
          optionLabel="label"
          optionValue="value"
          aria-label="Selecciona el municipio"
        />
        <button
          type="button"
          className={styles.primaryCircleButton}
          aria-label={isLoading ? "Cargando información del vehículo..." : "Añadir placa"}
          onClick={(e) => {
            if (!isLoading && plateInput.trim() && municipality) {
              onAddPlateClick();
            }
          }}
          disabled={isLoading || !plateInput.trim() || !municipality}
        >
          {isLoading ? (
            <i
              className={`pi pi-spin pi-spinner ${styles.primaryCircleButtonIcon}`}
              aria-hidden="true"
            />
          ) : (
            <i
              className={`pi pi-plus ${styles.primaryCircleButtonIcon}`}
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </>
  );
};

PlateInputSection.displayName = "PlateInputSection";

export { PlateInputSection };

