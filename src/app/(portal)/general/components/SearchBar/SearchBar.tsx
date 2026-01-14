import React from "react";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import styles from "./SearchBar.module.scss";

interface SearchBarProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  onClear: () => void;
  onAdd?: () => void;
  addLabel?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({
  placeholder,
  value,
  onChange,
  onSearch,
  onClear,
  onAdd,
  addLabel = "Añadir"
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSearch(value);
    }
    if (e.key === 'Escape') {
      onClear();
    }
  };

  return (
    <div className={styles.searchContainer}>
      <div className={`p-input-icon-left ${styles.searchInput}`}>
        <i className={`pi pi-search ${styles.searchIcon}`} aria-hidden="true" />
        <InputText
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {value && (
          <Button
            type="button"
            icon="pi pi-times"
            className={`p-button-text ${styles.clearButton}`}
            onClick={onClear}
            aria-label="Limpiar búsqueda"
            title="Limpiar búsqueda"
          />
        )}
      </div>
      {onAdd && (
        <Button 
          type="button" 
          className={`p-button-secondary ${styles.addButton}`} 
          onClick={onAdd}
          aria-label={addLabel}
          title={addLabel}
        >
          <span className={`pi pi-plus ${styles.addIcon}`} aria-hidden="true" />
          <span className={styles.addLabel}>{addLabel}</span>
        </Button>
      )}
    </div>
  );
};

export default SearchBar;
