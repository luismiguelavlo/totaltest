"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import styles from "./Tavbar.module.scss";
import { useSelector } from "react-redux";
import { selectCartCount } from "@/store/cart/cartSlice";
import { UnderDevelopmentModal } from "@/app/(home)/culture-modal";

const Tavbar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const cartCount = useSelector(selectCartCount);
  const searchParams = useSearchParams();
  const isGuestMode = searchParams.get('mode') === 'guest';
  const [showCultureModal, setShowCultureModal] = useState(false);

  // ✅ OPTIMIZADO: Determinar la tab activa basada en el pathname actual
  const activeTab = useMemo(() => {
    if (pathname?.startsWith("/general")) return "home";
    if (pathname?.startsWith("/cart")) return "profile";
    if (pathname?.startsWith("/profile")) return "notifications";
    if (pathname?.startsWith("/ai-chat")) return "likes";
    return null;
  }, [pathname]);

  // ✅ OPTIMIZADO: Prefetching estratégico de rutas comunes con modo invitado
  // Pre-carga las rutas más usadas para navegación instantánea
  useEffect(() => {
    const routesToPrefetch = ['/general', '/cart', '/profile'];
    routesToPrefetch.forEach(route => {
      // Solo prefetch si no estamos ya en esa ruta
      if (!pathname?.startsWith(route)) {
        const prefetchRoute = isGuestMode ? `${route}?mode=guest` : route;
        router.prefetch(prefetchRoute);
      }
    });
  }, [router, pathname, isGuestMode]);

  /**
   * Maneja la navegación preservando el modo invitado si está activo
   * @param route - Ruta a la que navegar
   */
  const handleNavigate = useCallback((route: string) => {
    if (isGuestMode) {
      const separator = route.includes('?') ? '&' : '?';
      router.push(`${route}${separator}mode=guest`);
      return;
    }
    router.push(route);
  }, [router, isGuestMode]);

  /**
   * Maneja la apertura del chat de IA preservando el modo invitado
   */
  const handleOpenChat = useCallback(() => {
    if (isGuestMode) {
      router.push(`/ai-chat?mode=guest`);
    } else {
      router.push("/ai-chat");
    }
  }, [router, isGuestMode]);

  /**
   * Maneja el clic en el botón de cultura
   */
  const handleCultureClick = useCallback(() => {
    setShowCultureModal(true);
  }, []);

  /**
   * Maneja el cierre del modal de cultura
   */
  const handleCloseCultureModal = useCallback(() => {
    setShowCultureModal(false);
  }, []);

  return (
    <div className={styles.tavbar}>
      <div className={styles.tabs}>
        <input
          id="home"
          type="radio"
          name="tabsMenu"
          onChange={() => handleNavigate("/general")}
          checked={activeTab === "home"}
        />
        <input
          id="profile"
          type="radio"
          name="tabsMenu"
          onChange={() => handleNavigate("/cart")}
          checked={activeTab === "profile"}
        />
        <input 
          id="likes" 
          type="radio" 
          name="tabsMenu"
          checked={activeTab === "likes"}
          readOnly
        />
        <input
          id="settings"
          type="radio"
          name="tabsMenu"
          onChange={handleCultureClick}
          checked={false}
        />
        <input
          id="notifications"
          type="radio"
          name="tabsMenu"
          onChange={() => handleNavigate("/profile")}
          checked={activeTab === "notifications"}
        />
        <div className={styles.buttons}>
          <label 
            htmlFor="home" 
            className={styles.label}
            style={{ cursor: "pointer" }}
            aria-label="Navegar a General"
          >
            <div className={styles.conteinerIcon}>
              <i className={`pi pi-home ${styles.icon}`} />
              <p className={styles.labelText}>General</p>
            </div>
          </label>
          <label 
            htmlFor="profile" 
            className={styles.label}
            style={{ cursor: "pointer" }}
            aria-label="Navegar al Carrito"
          >
            <div className={styles.conteinerIcon}>
              <i className={`pi pi-shopping-cart ${styles.icon}`} />
              {cartCount > 0 && (
                <span className={styles.cartBadge} aria-label={`Carrito con ${cartCount} elementos`}>
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
              <p className={styles.labelText}>Carrito</p>
            </div>
          </label>
          <button
            type="button"
            className={styles.iaChatLabel}
            onClick={handleOpenChat}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenChat();
              }
            }}
            aria-label="Abrir chat de inteligencia artificial"
          >
            <div className={styles.iaChatButton}>
              <svg className={styles.icon} fill="currentColor" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M9.11 5.5c.037.111.073.219.108.313v-.001l.09.23.072.182q.015.005.018.018a.1.1 0 0 1 0 .036q.013.01.014.025l.004.011c.093.19.173.41.251.626q.053.15.107.29l.01.018.008.018.014.039c.031.094.107.32.13.301l.897-2.332.018-.036a.7.7 0 0 1 .067-.201c.026-.058.051-.116.063-.171l1.395-.525 1.345-.529a.4.4 0 0 0-.12-.062l-.037-.014a45 45 0 0 0-1.221-.469c-.456-.17-.912-.34-1.362-.527l-.87-2.278L9.918 0 8.873 2.74 6.223 3.76l-.09.053L7.14 4.2c.017.033.045.036.077.04a.2.2 0 0 1 .055.01l1.067.415.508.199c.018.009.026.024.033.04l.006.011c.083.16.155.378.224.585M17.069 6.847q-.2-.554-.405-1.106l-.007-.014-.01-.022a40 40 0 0 0-.25-.646 22 22 0 0 1-.45-1.22l-.037-.018a1.7 1.7 0 0 1-.121.338q-.042.091-.076.183v.018a.04.04 0 0 1 0 .018c-.087.24-.18.478-.271.716q-.109.278-.213.558l-.013.025-.005.01a.04.04 0 0 0 0 .019.04.04 0 0 1 0 .018l-.018.018q-.155.416-.308.831a100 100 0 0 1-.75 1.994l-4.696 1.764-.023.04 4.718 1.767 1.776 4.746.067-.122q.318-.84.63-1.683c.364-.983.73-1.967 1.116-2.94l4.717-1.769-.025-.037-4.707-1.761c-.22-.571-.43-1.148-.64-1.725M7.998 11.464c.009-.009.047-.004.038.025l.788 2.154 2.17.79-.036.036-2.126.78c-.188.459-.355.926-.523 1.392q-.14.39-.284.78c-.024.008-.04-.045-.05-.08l-.008-.023c-.117-.297-.223-.6-.329-.902a18 18 0 0 0-.437-1.167l-2.163-.789.054-.044 2.125-.781q.15-.407.296-.815c.148-.408.295-.816.449-1.22a1 1 0 0 0 .022-.084c.006-.027.011-.05.013-.052z"
                />
                <path
                  fill="currentColor"
                  d="m19.556 13.762 1.172-.44h-.001a.098.098 0 0 1 .132.093l-.003.795a272 272 0 0 0 0 3.342v.008c-.12 1.808-1.433 2.946-3.215 3.002-.182.006-.365.004-.548.002l-.352-.002h-1.813q-.57-.002-1.139 0a.1.1 0 0 1-.045-.013.1.1 0 0 0-.057-.004h-.02a85 85 0 0 0-1.513 0q-.673.006-1.347.002a.1.1 0 0 0-.05.013c-.071.044-.224.184-.334.285l-.113.102c-.165.135-.335.276-.502.415l-.081.067-.663.554-.453.38q-.206.169-.42.338c-.21.167-.422.335-.621.511a.7.7 0 0 0-.109.116h-.016a3 3 0 0 0-.327.27c-.264.24-.522.477-.923.38a.75.75 0 0 1-.35-.23.1.1 0 0 1-.019-.038.04.04 0 0 0-.03-.032l-.013-.024-.015-.032-.01-.023-.06-.234-.003-.025v-2.68a.097.097 0 0 0-.09-.098l-.085-.009c-.087-.01-.176-.02-.26.005l-.029.004q-.125-.004-.25 0h-.379l-.011-.001h-.002l-.538-.073-.01-.002a6 6 0 0 1-.538-.155l-.013-.006c-.416-.202-.815-.45-1.127-.796a3.3 3.3 0 0 1-.35-.466c-.211-.352-.34-.766-.412-1.17l-.002-.015c-.05-1.531-.043-3.065-.035-4.6.004-.957.009-1.914 0-2.87q.004-.242.003-.477c.003-.967.006-1.834.663-2.664.175-.22.421-.452.65-.616.48-.344 1.152-.539 1.757-.567q1.179.005 2.358.005c.04 0 .078.025.092.063.039.104.076.216.112.324.036.112.072.221.108.316a18 18 0 0 0 .162.413q.015.003.018.018a.1.1 0 0 1 0 .036c.01.006.012.015.014.025l.004.01v.002a.097.097 0 0 1-.088.14 293 293 0 0 0-2.832.014q-.032-.005-.058.004a.1.1 0 0 1-.046.015 1.2 1.2 0 0 0-.457.116c-.244.072-.438.238-.611.415a1.7 1.7 0 0 0-.484 1.052v8.541c.059.611.444 1.185 1.006 1.438.461.208 1.074.186 1.658.165.297-.011.586-.022.844-.002a.78.78 0 0 1 .463.22c.05.056.161.286.161.356v1.881c0 .084.098.129.161.076l1.84-1.532.212-.173a9 9 0 0 0 .632-.54.1.1 0 0 1 .04-.023c.022-.006.035-.024.047-.04l.018-.024.005-.005.011-.011.08-.04a1.2 1.2 0 0 1 .366-.14.4.4 0 0 1 .064-.001c.032 0 .065 0 .092-.011a.1.1 0 0 1 .032-.008q.758.004 1.516 0l5.624.017a1.76 1.76 0 0 0 1.691-1.577v-3.766c0-.04.026-.077.064-.091"
                />
              </svg>
            </div>
          </button>
          <label 
            htmlFor="settings" 
            className={styles.label}
            style={{ cursor: "pointer" }}
            aria-label="Abrir información de Cultura"
          >
            <div className={styles.conteinerIcon}>
              <i className={`pi pi-palette ${styles.icon}`} />
              <p className={styles.labelText}>Cultura</p>
            </div>
          </label>
          <label 
            htmlFor="notifications" 
            className={styles.label}
            style={{ cursor: "pointer" }}
            aria-label="Navegar a Mi cuenta"
          >
            <div className={styles.conteinerIcon}>
              <i className={`pi pi-user ${styles.icon}`} />
              <p className={styles.labelText}>Mi cuenta</p>
            </div>
          </label>
          <div className={styles.underline}></div>
        </div>
      </div>

      <UnderDevelopmentModal
        visible={showCultureModal}
        onHide={handleCloseCultureModal}
        icon="/imgs/cultura.svg"
        title="🚧 Función en desarrollo 🚧"
        subtitle="Nuestro equipo técnico está trabajando para ofrecerte una mejor experiencia muy pronto."
        buttonLabel="Salir"
      />
    </div>
  );
};

export default Tavbar;