"use client";
import styles from "./SearcherVehicles.module.scss";
import {
  resetSearchResults,
  resetValidityState,
} from "@/store";
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import posthog from "posthog-js"; // Importa PostHog
import CustomAlert from "@/components/commons/custom-alert/CustomAlert";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";
import { useRouter, useSearchParams } from "next/navigation";
import { capitalizeFirstLetter } from "@/helpers/string.utils";
import { Navbar } from "@/components/commons/navbar/Navbar";

interface SearcherVehiclesProps {
  username: string;
  password: string;
}

export default function SearcherVehicles({
  username,
  password,
}: Readonly<SearcherVehiclesProps>) {
  const [value, setValue] = useState("");
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"error" | "success">("error");
  const [alertTitle, setAlertTitle] = useState("");
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const departmentName = searchParams.get("departmentName");
  const router = useRouter();

  const sanitizeInput = (input: string): string => {
    const trimmedInput = input.trim();
    return trimmedInput
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase();
  };

  const isValidPlate = (plate: string): boolean => {
    const plateRegex = /^[A-Z0-9]{1,10}$/;
    return plateRegex.test(plate.trim());
  };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const sanitizedValue = sanitizeInput(rawValue);
    if (sanitizedValue.length <= 10) {
      setValue(sanitizedValue);
    }
  };

  const handleClick = async () => {
    const cleanValue = sanitizeInput(value);

    dispatch(resetSearchResults());

    if (!cleanValue) {
      setAlertMessage("Por favor ingresa una placa");
      setAlertTitle("Campo requerido");
      setAlertType("error");
      setShowAlert(true);
      posthog.capture("vehicle_search_failed", { reason: "empty_input" });
      return;
    }

    if (!isValidPlate(cleanValue)) {
      setAlertMessage("Formato de placa inválido");
      setAlertTitle("Error de formato");
      setAlertType("error");
      setShowAlert(true);
      posthog.capture("vehicle_search_failed", {
        reason: "invalid_plate_format",
        value: cleanValue,
      });
      return;
    }

    // 🚫 SCI search deshabilitada: esta pantalla ya no usa useSearch/fetchValidities.
    // Mostrar mensaje amigable y sugerir el nuevo flujo de pagos (vehicle-payments).
    setAlertMessage(
      "La búsqueda de vigencias por esta pantalla ha sido deshabilitada. " +
        "Por favor usa la sección de Trámites vehiculares para consultar y pagar tus impuestos."
    );
    setAlertTitle("Funcionalidad deshabilitada");
    setAlertType("error");
    setShowAlert(true);

    posthog.capture("vehicle_search_disabled", {
      searchValue: cleanValue,
      source: "SearcherVehicles",
    });
  };

  const handleAlertClose = () => {
    setShowAlert(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleClick();
    }
  };

  const handleBack = () => {
  dispatch(resetValidityState()); // Reset del estado si es necesario
  router.push('/'); // Ir a la ruta principal
};

  return (
    <section className={`${styles.searcherVehicles}`}>
      <div className={styles.vehiclesDesktopContainer}>
        <div className={styles.headerBackContainerDesktop}>
        <div className="-ml-5"> 
        <Navbar
        showTitle={false}
        showButtonBack={true}
        showButtonRight={false}
        showMenu={false}
        showCalendar={false}
        showShoppingCart={false}
        showInfo={false}
        showRefresh={false}
        title="Volver"
        onBack={handleBack} 
      />
      </div>
          <h2 className={styles.titleBack}>
            Trámites de {capitalizeFirstLetter(departmentName ?? "")}
          </h2>
        </div>
        <h4 className={styles.title}>
          Añade las vigencias pendientes de tus vehículos
        </h4>
        <div className={styles.searcherVehiclesContainer}>
          <InputText
            type="text"
            className={`${styles.input}`}
            placeholder="Ingresa tu placa"
            value={value}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            maxLength={10}
            style={{ textTransform: "uppercase" }}
          />
          <Button
            icon="pi pi-search"
            rounded
            aria-label="Filter"
            className={`${styles.buttonCircle} p-button-primary`}
            onClick={handleClick}
          />
        </div>
      </div>
      <CustomAlert
        show={showAlert}
        message={alertMessage}
        title={alertTitle}
        type={alertType}
        onClose={handleAlertClose}
        autoClose={true}
        autoCloseTime={3000}
      />
    </section>
  );
}
