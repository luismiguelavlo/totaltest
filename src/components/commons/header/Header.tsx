"use client";
import { Button } from "primereact/button";
import styles from "./Header.module.scss";
const Header = ({ showBtnConsultation }: { showBtnConsultation: boolean }) => {
  const redirectToGobernacion = () => {
    // SEGURIDAD: Usar elemento <a> con rel="noopener noreferrer" para prevenir
    // que la nueva ventana acceda al objeto window.opener de la ventana original
    const link = document.createElement("a");
    link.href = "https://edeskprisma.syc.com.co/SANTANDER?openSupport=true";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  };

  return (
    <header
      className={`${styles.header} flex justify-content-center align-items-center`}
    >
      <section className="flex justify-content-between align-items-center">
        <img src="/imgs/total-logo.svg" alt="Total Logo" />

        {showBtnConsultation && (
          <Button
            className={`${styles.buttonCustom} p-button-secondary`}
            label="Soporte"
            outlined
            rounded
            onClick={redirectToGobernacion}
          />
        )}
      </section>
    </header>
  );
};

export default Header;
