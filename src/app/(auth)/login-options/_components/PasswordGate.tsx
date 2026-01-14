"use client";

import React, { useState, FormEvent } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useToast } from "@/contexts/ToastProvider";
import { useRouter } from "next/navigation";
import { useStorage } from "@/hooks";
import styles from "./PasswordGate.module.scss";

/**
 * Contraseña de acceso - Obtenida desde variable de entorno
 * 
 * SEGURIDAD: Esta validación se hace en el cliente, por lo que la contraseña
 * será visible en el bundle. Para mayor seguridad, se recomienda mover esta
 * validación a una API route del servidor.
 * 
 * Variable de entorno requerida: NEXT_PUBLIC_LOGIN_PASSWORD
 * Siempre usa NEXT_PUBLIC_LOGIN_PASSWORD sin condiciones
 */
const LOGIN_PASSWORD = process.env.NEXT_PUBLIC_LOGIN_PASSWORD ?? "";
const STORAGE_KEY = "login-access-granted";
const STORAGE_EXPIRY_KEY = "login-access-expiry";
const EXPIRY_HOURS = 24; // Acceso válido por 24 horas

/**
 * Componente que solicita contraseña antes de permitir acceso a /login-options
 * Validación simple en el cliente, sin necesidad de API routes
 */
export const PasswordGate: React.FC = () => {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();
  
  // ✅ Mejor práctica: Usar useStorage hook para manejo seguro de sessionStorage
  const [, setAccessValue, , isStorageAvailable] = useStorage(STORAGE_KEY, 'sessionStorage');
  const [, setExpiryValue] = useStorage(STORAGE_EXPIRY_KEY, 'sessionStorage');
  
  // Fallback en memoria si storage no está disponible (modo privado)
  const [memoryAccess, setMemoryAccess] = useState<{ granted: boolean; expiry: number } | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!password.trim()) {
      toast.show({
        severity: "warn",
        summary: "Campo requerido",
        detail: "Por favor ingresa la contraseña",
      });
      return;
    }

    setIsLoading(true);

    // Validación simple en el cliente
    // NOTA: Para mayor seguridad, esta validación debería hacerse en el servidor
    if (password.trim() === LOGIN_PASSWORD) {
      const expiryTime = Date.now() + EXPIRY_HOURS * 60 * 60 * 1000;
      
      // ✅ Mejor práctica: Guardar en storage si está disponible, sino usar memoria
      if (isStorageAvailable) {
        const success = setAccessValue("true") && setExpiryValue(expiryTime.toString());
        if (!success) {
          // Si falla guardar en storage, usar memoria como fallback
          setMemoryAccess({ granted: true, expiry: expiryTime });
        }
      } else {
        // Modo privado: usar memoria como fallback
        setMemoryAccess({ granted: true, expiry: expiryTime });
        toast.show({
          severity: "info",
          summary: "Modo privado detectado",
          detail: "El acceso se guardará solo en esta sesión",
        });
      }

      toast.show({
        severity: "success",
        summary: "Acceso concedido",
        detail: "Redirigiendo...",
      });

      // ✅ Mejor práctica: Usar router.refresh() en lugar de window.location.reload()
      // Esto mantiene el estado de React y es más eficiente
      setTimeout(() => {
        router.refresh();
      }, 500);
    } else {
      toast.show({
        severity: "error",
        summary: "Acceso denegado",
        detail: "Contraseña incorrecta",
      });
      setPassword("");
    }

    setIsLoading(false);
  };

  return (
    <div className={styles.container}>
      <div className={styles.gate}>
        <img
          className={styles.logo}
          src="/imgs/logosolo.svg"
          alt="Total App"
        />
        <h2 className={styles.title}>Acceso Restringido</h2>
        <p className={styles.subtitle}>
          Por favor ingresa la contraseña para acceder a la página de inicio de sesión
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <InputText
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Ingresa la contraseña"
            className={styles.input}
            disabled={isLoading}
            autoFocus
          />

          <Button
            type="submit"
            className="p-button-primary"
            label={isLoading ? "Verificando..." : "Acceder"}
            loading={isLoading}
            disabled={isLoading === true || password.trim() === ''}
          />
        </form>
      </div>
    </div>
  );
};

