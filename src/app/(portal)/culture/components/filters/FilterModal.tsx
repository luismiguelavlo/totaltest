"use client";

import React, { useState, useRef } from "react";
import { Dropdown } from "primereact/dropdown";
import { Calendar } from "primereact/calendar";
import { Button } from "primereact/button";
import { Navbar } from "@/components/commons/navbar/Navbar";
import styles from "./FilterModal.module.scss";
import { DROPDOWN_ITEM_STYLE, DROPDOWN_PANEL_STYLE } from "@/app/(portal)/general/components/AddEntitySheet/components/FormField/dropdownStyles";

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyFilters: (filters: FilterData) => void;
  onClearFilters: () => void;
}

interface FilterData {
  location: string;
  date: Date | null;
}

// Componente extraído para el template del dropdown
const DropdownItemTemplate: React.FC<{ option: { label: string; value: string } }> = ({ option }) => (
  <div style={DROPDOWN_ITEM_STYLE}>
    {option.label}
  </div>
);

// Wrapper para usar con PrimeReact Dropdown (PrimeReact pasa el option directamente)
const DropdownItemTemplateWrapper = (option: { label: string; value: string }) => (
  <DropdownItemTemplate option={option} />
);

const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  onApplyFilters,
  onClearFilters,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const calendarRef = useRef<any>(null);

  const locations = [
    { label: "Todas las ubicaciones", value: "" },
    { label: "Bucaramanga", value: "bucaramanga" },
    { label: "Bogotá", value: "bogota" },
    { label: "Medellín", value: "medellin" },
    { label: "Cali", value: "cali" },
    { label: "Barranquilla", value: "barranquilla" },
  ];

  const handleApplyFilters = () => {
    onApplyFilters({
      location: selectedLocation,
      date: selectedDate,
    });
    onClose();
  };

  const handleClearFilters = () => {
    setSelectedLocation("");
    setSelectedDate(null);
    onClearFilters();
    onClose(); // Cerrar modal después de limpiar
  };

  const handleCloseWithTransition = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 300);
  };

  const handleOpenCalendar = () => {
    calendarRef.current?.show();
  };

  const handleOverlayKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      handleCloseWithTransition();
    }
  };

  const handleCalendarWrapperKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleOpenCalendar();
    }
  };


  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <button
        type="button"
        className={styles.overlayButton}
        onClick={handleCloseWithTransition}
        onKeyDown={handleOverlayKeyDown}
        aria-label="Cerrar modal"
      />
      <dialog
        open={isOpen}
        className={`${styles.modal} ${isClosing ? styles.closing : ""}`}
        aria-modal="true"
        aria-labelledby="filter-modal-title"
      >
        <h2 id="filter-modal-title" className={styles.srOnly}>Filtros</h2>
        <Navbar
          title="Filtros"
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          onBack={handleCloseWithTransition}
        />
        
        <section 
          className={styles.content} 
          aria-label="Contenido del modal de filtros"
        >
          <div className={styles.filterGroup}>
            <Dropdown
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.value)}
              options={locations}
              placeholder="Ubicación"
              className={styles.locationDropdown}
              appendTo="self"
              itemTemplate={DropdownItemTemplateWrapper}
            panelStyle={DROPDOWN_PANEL_STYLE}
            />
          </div>

          <div className={styles.filterGroup}>
            <button
              type="button"
              className={styles.inputWrapper}
              onClick={handleOpenCalendar}
              onKeyDown={handleCalendarWrapperKeyDown}
              aria-label="Seleccionar fecha"
            >
              <Calendar
                ref={calendarRef}
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.value as Date);
                  calendarRef.current?.hide();
                }}
                placeholder="Fecha"
                className={styles.dateCalendar}
                appendTo="self"
                readOnlyInput={true}
                locale="es"
              />
            </button>
          </div>

          <div className={styles.buttonGroup}>
            <Button
              onClick={handleApplyFilters}
              className={styles.filterButton}
            >
              <span className={styles.filterButtonLabel}>Filtrar</span>
            </Button>
            <Button
              onClick={handleClearFilters}
              className={styles.clearButton}
            >
              <span className={styles.clearButtonLabel}>Limpiar filtro</span>
            </Button>
          </div>
        </section>
      </dialog>
    </div>
  );
};

export default FilterModal;
