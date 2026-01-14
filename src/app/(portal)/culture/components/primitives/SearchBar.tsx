"use client";

import React from "react";
import { InputText } from "primereact/inputtext";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  wrapperClassName?: string;
  inputClassName?: string;
  iconClassName?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = "Titulo del evento",
  wrapperClassName,
  inputClassName,
  iconClassName,
}) => {
  return (
    <div className={wrapperClassName}>
      <i className={`pi pi-search ${iconClassName ?? ""}`} />
      <InputText
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClassName}
      />
    </div>
  );
};


