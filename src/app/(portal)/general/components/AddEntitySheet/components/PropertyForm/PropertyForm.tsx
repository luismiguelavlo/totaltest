import React from "react";
import FormField from "../FormField/FormField";

type DropdownOption = { label: string; value: string | number };

import { Control, FieldErrors } from "react-hook-form";

interface PropertyFormValues {
  nickname: string;
  department: string | number | null;
  city: string | number | null;
  address: string;
}

type PropertyFormProps = {
  control: Control<PropertyFormValues>;
  errors: FieldErrors<PropertyFormValues>;
  departments: ReadonlyArray<DropdownOption>;
  cities: ReadonlyArray<DropdownOption>;
  loadingDepartments?: boolean;
  loadingMunicipalities?: boolean;
  onDepartmentChange?: (departmentId: number | null) => void;
  controlClass: string;
  inputClass: string;
  dropdownClass: string;
  errorTextClass: string;
  dropdownItemStyle: React.CSSProperties;
  dropdownPanelStyle: React.CSSProperties;
};

const PropertyForm: React.FC<PropertyFormProps> = ({
  control,
  errors,
  departments,
  cities,
  loadingDepartments = false,
  loadingMunicipalities = false,
  onDepartmentChange,
  controlClass,
  inputClass,
  dropdownClass,
  errorTextClass,
  dropdownItemStyle,
  dropdownPanelStyle,
}) => {
  // Función helper para determinar el placeholder del campo de municipio
  const getCityPlaceholder = (): string => {
    if (loadingMunicipalities) {
      return "Cargando municipios...";
    }
    if (cities.length === 0) {
      return "Selecciona un departamento primero";
    }
    return "Municipio";
  };

  return (
    <>
      <div className={controlClass}>
        <FormField
          name="nickname"
          control={control}
          error={errors.nickname}
          type="text"
          placeholder="Nombre distintivo del inmueble"
          inputClassName={inputClass}
        />
        {errors.nickname?.message && (
          <small id="prop-nick-error" className={errorTextClass}>{String(errors.nickname.message)}</small>
        )}
      </div>

      <div className={controlClass}>
        <FormField
          name="department"
          control={control}
          error={errors.department}
          type="dropdown"
          placeholder={loadingDepartments ? "Cargando departamentos..." : "Departamento"}
          options={departments}
          dropdownClassName={dropdownClass}
          dropdownItemStyle={dropdownItemStyle}
          dropdownPanelStyle={dropdownPanelStyle}
          disabled={loadingDepartments}
          onChange={(value) => {
            // Llamar al callback cuando cambia el departamento
            if (onDepartmentChange) {
              onDepartmentChange(value as number | null);
            }
          }}
        />
        {errors.department?.message && (
          <small id="prop-dept-error" className={errorTextClass}>{String(errors.department.message)}</small>
        )}
      </div>

      <div className={controlClass}>
        <FormField
          name="city"
          control={control}
          error={errors.city}
          type="dropdown"
          placeholder={getCityPlaceholder()}
          options={cities}
          dropdownClassName={dropdownClass}
          dropdownItemStyle={dropdownItemStyle}
          dropdownPanelStyle={dropdownPanelStyle}
          disabled={loadingMunicipalities || cities.length === 0}
        />
        {errors.city?.message && (
          <small id="prop-city-error" className={errorTextClass}>{String(errors.city.message)}</small>
        )}
      </div>

      <div className={controlClass}>
        <FormField
          name="address"
          control={control}
          error={errors.address}
          type="text"
          placeholder="Dirección"
          inputClassName={inputClass}
        />
        {errors.address?.message && (
          <small id="prop-address-error" className={errorTextClass}>{String(errors.address.message)}</small>
        )}
      </div>
    </>
  );
};

export default PropertyForm;


