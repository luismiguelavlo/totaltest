"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/commons/navbar/Navbar";
import Tavbar from "../_components/tavbar/Tavbar";
import ErrorBoundary from "@/components/commons/Boundary/ErrorBoundary";
import styles from "./page.module.scss";
import { Button } from "primereact/button";
import { Badge } from "primereact/badge";
import { useTokenManager } from "@/utils/tokenManager";
import { useLogout } from "@/hooks/useLogout";
import ConfirmDialog from "./_components/confirm-dialog";
import Image from "next/image";

const items = [
  {
    key: "personal-info",
    label: "Mi información personal",
    icon: "pi pi-user-edit",
    badge: undefined,
  },
  // {
  //   key: "change-password",
  //   label: "Cambio de contraseña",
  //   icon: "pi pi-key",
  //   badge: undefined,
  // },
  // {
  //   key: "cards",
  //   label: "Mis tarjetas",
  //   icon: "pi pi-credit-card",
  //   badge: undefined,
  // },
  {
    key: "alerts",
    label: "Mis alertas",
    icon: "pi pi-bell",
    badge: undefined,
  },
  // {
  //   key: "support",
  //   label: "Soporte",
  //   icon: "pi pi-receipt",
  //   badge: 10,
  // },
  {
    key: "logout",
    label: "Desconectar",
    icon: "pi pi-sign-out",
    badge: undefined,
  },
];

const guestItems = [
  {
    key: "login",
    label: "Ingresar",
    icon: "pi pi-sign-in",
    badge: undefined,
  },
];

const ProfilePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { clearToken } = useTokenManager();
  const isGuestMode = searchParams.get('mode') === 'guest';
  const [isLoading, setIsLoading] = useState(false);
  const { logout, loading: logoutLoading } = useLogout();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleNavigate = (key: string) => {
    if (isGuestMode) {
      // Modo invitado - solo ingresar
      if (key === "login") {
        router.push("/login-options");
      }
    } else {
      // Modo autenticado
      if (key === "personal-info") {
        router.push("/profile/edit_profile");
      // } else if (key === "cards") {
      //   router.push("/profile/mycart");
      // } else if (key === "change-password") {
      //   router.push("/profile/change-password");
      } else if (key === "alerts") {
        router.push("/profile/alerts");
      // } else if (key === "support") {
      //   router.push("/profile/support");
      } else if (key === "logout") {
        setShowLogoutDialog(true);
      }
    }
  };

  /**
   * Maneja el proceso de logout del usuario
   * 
   * Esta función se encarga de:
   * - Cerrar sesión en Supabase
   * - Invalidar sesión en el backend
   * - Limpiar tokens de autenticación
   * - Limpiar estado de Redux
   * - Redirigir al usuario a la página de login
   */
  const handleLogout = async () => {
    try {
      await logout(); // POST /auth/signout (cierra Supabase + backend)
    } finally {
      clearToken(); // compatibilidad local si aplica
    }
  };

  /**
   * Maneja el proceso de eliminación de cuenta del usuario
   * 
   * Esta función se encarga de:
   * - Eliminar la cuenta del usuario
   * - Limpiar todos los datos asociados
   * - Redirigir al usuario a la página principal
   * 
   * @todo Implementar lógica completa de eliminación:
   * - Llamar al endpoint de eliminación de cuenta
   * - Limpiar todos los datos del usuario del store
   * - Invalidar tokens en el servidor
   * - Mostrar confirmación de eliminación exitosa
   * - Logging de eventos de eliminación
   */
  const handleDeleteAccount = async () => {
    try {
      // TODO: Implementar llamada al API para eliminar cuenta
      // await deleteUserAccount();
      
      // Limpiar tokens y datos de sesión
      logout();
      clearToken();
      
      // Cerrar el dialog
      setShowDeleteDialog(false);
      
      // Redirigir a la página principal
      router.push("/");
      
      // TODO: Mostrar toast de éxito
    } catch (error) {
      // TODO: Mostrar toast de error
      // Log error in development only
      if (process.env.NODE_ENV === 'development') {
        console.error("Error al eliminar la cuenta:", error);
      }
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    key: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleNavigate(key);
    }
  };

  // Mostrar loading mientras se determina el estado
  if (isLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingContent}>
            <img src="/imgs/Diseño logo.gif" alt="Cargando" className={styles.loadingGif} />
          </div>
        </div>
      </div>
    );
  }

  // Determinar qué items mostrar basado en el modo
  const menuItems = isGuestMode ? guestItems : items;

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // El ErrorBoundary manejará el error automáticamente
        // Aquí podrías agregar logging adicional si es necesario
      }}
    >
      <div className={styles.container}>
        <Navbar
          showTitle={true}
          showButtonBack={false}
          showButtonRight={false}
          showMenu={false}
          showCalendar={false}
          showShoppingCart={false}
          showInfo={false}
          showRefresh={false}
          title="Mi cuenta"
          onBack={() => router.back()}
        />

        <main className="main-container">
          <div className={styles.cardsContainer}>
            {menuItems.map((item) => (
              <div
                key={item.key}
                className={styles.card}
                role="button"
                tabIndex={0}
                aria-label={item.label}
                onClick={() => handleNavigate(item.key)}
                onKeyDown={(e) => handleKeyDown(e, item.key)}
              >
                               <div className={`${styles.iconCircle} ${item.key === 'alerts' ? styles.alerts : ''}`} aria-hidden="true">
                   <i className={item.icon} />
                   {item.badge ? (
                     <div className={styles.badgeContainer}>
                       <Badge value={item.badge} severity="danger" />
                     </div>
                   ) : null}
                 </div>
                 <div className={styles.cardText}>{item.label}</div>
                 <div className={styles.spacer} />
                               <div className={styles.chevronContainer}>
                   <i className={`pi pi-chevron-right ${styles.chevronIcon}`} />
                 </div>
              </div>
            ))}
             {!isGuestMode && (
            <div 
              className={styles.deleteAccountLink}
              role="button"
              tabIndex={0}
              aria-label="Eliminar cuenta"
              onClick={() => setShowDeleteDialog(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setShowDeleteDialog(true);
                }
              }}
            >
              Eliminar cuenta
            </div>
          )}
          </div>
          
         
                 </main>

         <Tavbar />

         <ConfirmDialog
          visible={showLogoutDialog}
          onHide={() => setShowLogoutDialog(false)}
          onConfirm={async () => {
            await handleLogout();
            setShowLogoutDialog(false);
            // La redirección ya está manejada por useLogout
          }}
          onCancel={() => setShowLogoutDialog(false)}
          svgIcon={
            <Image
              src="/imgs/logout.svg"
              alt="Logout"
              width={242}
              height={242}
            />
          }
          title="¿Deseas desconectarte?"
          subtitle="Para poder realizar pagos debes crear un PIN de seguridad de 4 dígitos"
        />

        <ConfirmDialog
          visible={showDeleteDialog}
          onHide={() => setShowDeleteDialog(false)}
          onConfirm={() => {
            setShowDeleteDialog(false);
            router.push("/profile/delete");
          }}
          onCancel={() => setShowDeleteDialog(false)}
          svgIcon={
            <Image
              src="/imgs/delete.svg"
              alt="Delete Account"
              width={176}
              height={176}
            />
          }
          title="¿Seguro quieres eliminar tu cuenta?"
          subtitle="!Esta acción eliminará tu cuenta y todos tus datos. No podrás restaurarlos."
          confirmLabel="Continuar"
          confirmButtonType="transparent"
        />
       </div>
    </ErrorBoundary>
   );
};

export default ProfilePage;

