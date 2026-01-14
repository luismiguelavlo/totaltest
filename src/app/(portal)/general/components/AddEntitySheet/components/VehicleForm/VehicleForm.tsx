import React from "react";
import FormField from "../FormField/FormField";
import styles from "../../AddEntitySheet.module.scss";

type DropdownOption = { label: string; value: string };

import { Control, FieldErrors } from "react-hook-form";

interface VehicleFormValues {
  plate: string;
  municipality?: string;
  department?: string;
  docType?: string;
  docNumber?: string;
}

type VehicleFormProps = {
  control: Control<VehicleFormValues>;
  errors: FieldErrors<VehicleFormValues>;
  onPlateInput: (e: React.FormEvent<HTMLInputElement>) => void;
  vehicleDepartments: ReadonlyArray<DropdownOption>;
  municipalities: ReadonlyArray<DropdownOption>;
  documentTypes: ReadonlyArray<DropdownOption>;
  controlClass: string;
  inputClass: string;
  dropdownClass: string;
  errorTextClass: string;
  dropdownItemStyle: React.CSSProperties;
  dropdownPanelStyle: React.CSSProperties;
  showPlateField?: boolean;
};

const VehicleForm: React.FC<VehicleFormProps> = ({
  control,
  errors,
  onPlateInput,
  vehicleDepartments,
  municipalities,
  documentTypes,
  controlClass,
  inputClass,
  dropdownClass,
  errorTextClass,
  dropdownItemStyle,
  dropdownPanelStyle,
  showPlateField = true,
}) => {
  return (
    <>
    {/*
      <div className={controlClass}>
        <FormField
          name="department"
          control={control}
          error={errors.department}
          type="dropdown"
          placeholder="Departamento"
          options={vehicleDepartments}
          dropdownClassName={dropdownClass}
          dropdownItemStyle={dropdownItemStyle}
          dropdownPanelStyle={dropdownPanelStyle}
        />
        {errors.department?.message && (
          <small id="veh-dept-error" className={errorTextClass}>{String(errors.department.message)}</small>
        )}
      </div>
      */}
      {showPlateField && (
        <div className={controlClass}>
          <FormField
            name="plate"
            control={control}
            error={errors.plate}
            type="text"
            placeholder="Placa del vehículo"
            inputClassName={`${inputClass} ${styles.inputUppercase}`}
            maxLength={6}
            onInput={onPlateInput}
          />
          {errors.plate?.message && (
            <small id="veh-plate-error" className={errorTextClass}>{String(errors.plate.message)}</small>
          )}
        </div>
      )}
      {showPlateField && (
        <div className={controlClass}>
          <FormField
            name="municipality"
            control={control}
            error={errors.municipality}
            type="dropdown"
            placeholder="Municipio"
            options={municipalities}
            dropdownClassName={dropdownClass}
            dropdownItemStyle={dropdownItemStyle}
            dropdownPanelStyle={dropdownPanelStyle}
          />
          {errors.municipality?.message && (
            <small id="veh-municipality-error" className={errorTextClass}>{String(errors.municipality.message)}</small>
          )}
        </div>
      )}
      {/*
      <div className={controlClass}>
        <FormField
          name="docType"
          control={control}
          error={errors.docType}
          type="dropdown"
          placeholder="Tipo de documento"
          options={documentTypes}
          dropdownClassName={dropdownClass}
          dropdownItemStyle={dropdownItemStyle}
          dropdownPanelStyle={dropdownPanelStyle}
        />
        {errors.docType?.message && (
          <small id="veh-doctype-error" className={errorTextClass}>{String(errors.docType.message)}</small>
        )}
      </div>

      <div className={controlClass}>
        <FormField
          name="docNumber"
          control={control}
          error={errors.docNumber}
          type="text"
          placeholder="Número de documento"
          inputClassName={inputClass}
          inputMode="numeric"
          pattern={'\\d*'}
          onInput={onDocNumberInput}
          maxLength={10}
        />
        {errors.docNumber?.message && (
          <small id="veh-docnum-error" className={errorTextClass}>{String(errors.docNumber.message)}</small>
        )}
      </div>
      */}
    </>
  );
};

export default VehicleForm;


