"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import { InputTextarea } from "primereact/inputtextarea";
import { InputText } from "primereact/inputtext";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import styles from "./page.module.scss";

const PQRFormPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isGuestMode = searchParams.get('mode') === 'guest';
  const [caseDetails, setCaseDetails] = useState("");
  
  // Estados para campos de usuario invitado
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [correoElectronico, setCorreoElectronico] = useState("");
  const [numeroCelular, setNumeroCelular] = useState("");

  const handleSubmit = () => {
    // En modo invitado, redirigir a la búsqueda de tickets
    if (isGuestMode) {
      router.push("/profile/support?mode=guest");
    } else {
      router.push("/profile/support?mode=in-progress");
    }
  };

  const handleUploadEvidence = () => {
    // Funcionalidad de carga de archivos requiere integración con backend
  };

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary manejará el error automáticamente
      }}
    >
      <div className={styles.container}>
        <Navbar
          showTitle={true}
          showButtonBack={true}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Nueva PQR"
          onBack={() => router.back()}
        />

        <main className="main-container">
          
            <div className={styles.contentSection}>
              {/* Campos de usuario invitado */}
              {isGuestMode && (
                <div className={styles.userFieldsContainer}>
                  <div className={styles.inputGroup}>
                    <InputText
                      value={nombres}
                      onChange={(e) => setNombres(e.target.value)}
                      placeholder="Nombres"
                      className={styles.inputField}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <InputText
                      value={apellidos}
                      onChange={(e) => setApellidos(e.target.value)}
                      placeholder="Apellidos"
                      className={styles.inputField}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <InputText
                      value={numeroDocumento}
                      onChange={(e) => setNumeroDocumento(e.target.value)}
                      placeholder="Número de documento"
                      className={styles.inputField}
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <InputText
                      value={correoElectronico}
                      onChange={(e) => setCorreoElectronico(e.target.value)}
                      placeholder="Correo electrónico"
                      className={styles.inputField}
                      type="email"
                    />
                  </div>
                  <div className={styles.inputGroup}>
                    <InputText
                      value={numeroCelular}
                      onChange={(e) => setNumeroCelular(e.target.value)}
                      placeholder="Número de celular"
                      className={styles.inputField}
                      type="tel"
                    />
                  </div>
                </div>
              )}

              {/* Área de texto para detalles del caso */}
              <div className={styles.textAreaContainer}>
                <InputTextarea
                  value={caseDetails}
                  onChange={(e) => setCaseDetails(e.target.value)}
                  placeholder="Detalles del caso"
                  className={styles.textArea}
                  rows={8}
                  autoResize
                />
              </div>

              {/* Sección de evidencias */}
              <div className={styles.evidenceSection}>
                <div className={styles.evidenceTitle}>Sin evidencias</div>
                <div className={styles.evidenceInfo}>
                  Formatos válidos: .jpg .pdf .png, Tamaños max.: 4Mb
                </div>
                <button
                  className={`p-button p-button-secondary ${styles.uploadButton}`}
                  onClick={handleUploadEvidence}
                  type="button"
                >
                  <span>Cargar evidencia</span>
                  <i className="pi pi-upload" style={{ fontSize: '18px' }} />
                </button>
              </div>
            </div>
            <div className="buttons">
          <button
            className={`p-button p-button-primary ${styles.submitButton}`}
            onClick={handleSubmit}
            type="button"
          >
            <span>Enviar</span>
          </button>
        </div>
        </main>
       
      </div>
    </ErrorBoundary>
  );
};

export default PQRFormPage;
