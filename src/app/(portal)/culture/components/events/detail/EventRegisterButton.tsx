"use client";

import React from "react";
import { Button } from "primereact/button";
import styles from "../../ui/EventDetailPage.module.scss";
import { isEventExpired } from "../../../../../lib/utils";

interface EventRegisterButtonProps {
  onRegister?: () => void;
  eventDate?: string;
}

export const EventRegisterButton: React.FC<EventRegisterButtonProps> = ({ 
  onRegister, 
  eventDate 
}) => {
  // Si no hay fecha o está vencido, no mostrar el botón
  if (!eventDate || isEventExpired(eventDate)) {
    return null;
  }

  return (
    <Button
      className={styles.registerButton}
      label="Registrarme"
      onClick={onRegister}
    />
  );
};
