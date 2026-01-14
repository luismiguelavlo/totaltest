import React, { useCallback } from "react";
import { Controller, Control } from "react-hook-form";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";

type DropdownOption = { label: string; value: string | number };

/**
 * Componente para renderizar un item del dropdown
 */
interface DropdownItemProps {
  option: DropdownOption;
  style?: React.CSSProperties;
}

const DropdownItem: React.FC<DropdownItemProps> = ({ option, style }) => (
  <div style={style}>{option.label}</div>
);

type FormFieldProps = {
  name: string;
  control: Control<any>;
  error?: { message?: string };
  type: "text" | "dropdown";
  placeholder: string;
  options?: ReadonlyArray<DropdownOption>;
  maxLength?: number;
  inputMode?: "numeric" | "text";
  pattern?: string;
  onInput?: (e: React.FormEvent<HTMLInputElement>) => void;
  onChange?: (value: string | number | null) => void;
  disabled?: boolean;
  inputClassName?: string;
  dropdownClassName?: string;
  dropdownItemStyle?: React.CSSProperties;
  dropdownPanelStyle?: React.CSSProperties;
};

const FormField: React.FC<FormFieldProps> = ({
  name,
  control,
  error,
  type,
  placeholder,
  options = [],
  maxLength,
  inputMode,
  pattern,
  onInput,
  onChange,
  disabled = false,
  inputClassName,
  dropdownClassName,
  dropdownItemStyle,
  dropdownPanelStyle,
}) => {
  const computedInputClassName = `${inputClassName ?? ""} ${error ? "p-invalid" : ""}`.trim();
  const computedDropdownClassName = `${dropdownClassName ?? ""} ${error ? "p-invalid" : ""}`.trim();

  // Función memoizada para el template del dropdown item
  const renderDropdownItem = useCallback(
    (option: any) => (
      <DropdownItem option={option as DropdownOption} style={dropdownItemStyle} />
    ),
    [dropdownItemStyle]
  );

  if (type === "dropdown") {
    return (
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <Dropdown
            className={computedDropdownClassName}
            options={[...options] as any}
            value={field.value}
            onChange={(e) => {
              field.onChange(e.value);
              // Llamar al callback onChange si está definido
              if (onChange) {
                onChange(e.value);
              }
            }}
            placeholder={placeholder}
            disabled={disabled}
            itemTemplate={renderDropdownItem}
            panelStyle={dropdownPanelStyle}
          />
        )}
      />
    );
  }

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <InputText
          className={computedInputClassName}
          placeholder={placeholder}
          aria-label={placeholder}
          maxLength={maxLength}
          inputMode={inputMode}
          pattern={pattern}
          onInput={onInput}
          value={String(field.value ?? '')}
          onChange={field.onChange}
          onBlur={field.onBlur}
          name={field.name}
          ref={field.ref}
        />
      )}
    />
  );
};

export default FormField;


