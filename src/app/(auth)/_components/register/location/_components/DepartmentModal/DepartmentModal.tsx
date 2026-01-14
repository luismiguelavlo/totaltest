"use client";

import React, { useState, useMemo } from "react";
import { Dialog } from "primereact/dialog";
import { Navbar } from "@/components/commons/navbar/Navbar";
import styles from "./DepartmentModal.module.scss";

interface DepartmentOption {
  value: number;
  label: string;
}

interface DepartmentModalProps {
  visible: boolean;
  onHide: () => void;
  onSelect: (departmentId: number) => void;
  options: DepartmentOption[];
  loading?: boolean;
}

/**
 * Modal para seleccionar departamento
 * 
 * Bottom sheet que se desliza desde abajo con:
 * - Header con botón de retroceso y título
 * - Campo de búsqueda
 * - Lista scrollable de departamentos
 */
export const DepartmentModal: React.FC<DepartmentModalProps> = ({
  visible,
  onHide,
  onSelect,
  options,
  loading = false,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  // Filtrar departamentos basándose en la búsqueda
  const filteredOptions = useMemo(() => {
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery.length === 0) {
      return options;
    }
    const query = trimmedQuery.toLowerCase();
    return options.filter((option) =>
      option.label.toLowerCase().includes(query)
    );
  }, [options, searchQuery]);

  const handleSelect = (departmentId: number) => {
    onSelect(departmentId);
    setSearchQuery("");
    onHide();
  };

  const handleClose = () => {
    setSearchQuery("");
    onHide();
  };

  const getEmptyMessage = (): string => {
    if (searchQuery.trim().length > 0) {
      return "No se encontraron departamentos";
    }
    return "No hay departamentos disponibles";
  };

  const renderListContent = () => {
    if (loading) {
      return (
        <div className={styles.loadingMessage}>
          Cargando departamentos...
        </div>
      );
    }

    if (filteredOptions.length === 0) {
      return (
        <div className={styles.emptyMessage}>
          {getEmptyMessage()}
        </div>
      );
    }

    return filteredOptions.map((option) => (
      <button
        key={option.value}
        className={styles.listItem}
        onClick={() => handleSelect(option.value)}
        type="button"
        aria-label={`Seleccionar ${option.label}`}
      >
        <p className={styles.itemText}>{option.label}</p>
        <i className={`pi pi-chevron-right ${styles.chevronIcon}`} />
      </button>
    ));
  };

  return (
    <Dialog
      visible={visible}
      onHide={handleClose}
      position="bottom"
      appendTo={globalThis.window === undefined ? undefined : document.body}
      baseZIndex={1000000000002}
      dismissableMask
      className={styles.dialog}
      contentClassName={styles.dialogContent}
      maskClassName={styles.mask}
      style={{ width: "100vw", maxWidth: "100vw", margin: 0 }}
      modal
      draggable={false}
      resizable={false}
      showHeader={false}
    >
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Departamento"
          onBack={handleClose}
        />
      <div className={styles.container}>
        {/* Header */}
      

        {/* Campo de búsqueda */}
        <div className={styles.searchContainer}>
          <span className={styles.searchIcon}>
            <i className="pi pi-search" />
          </span>
          <input
            className={styles.searchInput}
            type="text"
            placeholder="Nombre del departamento"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={loading}
          />
        </div>

        {/* Lista de departamentos */}
        <div className={styles.listContainer}>
          {renderListContent()}
        </div>
      </div>
    </Dialog>
  );
};

