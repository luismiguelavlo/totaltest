"use client";

import React, { useCallback, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";

// Import Swiper styles
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import styles from "./Banner.module.scss";

const Banner = () => {
  const swiperRef = useRef<SwiperType | null>(null);

  /**
   * Fuerza el ancho de todos los slides a 100%
   * Necesario porque Swiper aplica estilos inline que sobrescriben el CSS
   * @param swiper - Instancia de Swiper (opcional, usa ref si no se proporciona)
   */
  const forceSlideWidth = useCallback((swiper?: SwiperType) => {
    try {
      const swiperInstance = swiper ?? swiperRef.current;
      if (!swiperInstance) return;

      // Verificar que slides existe antes de acceder
      if (!swiperInstance.slides) return;

      const slides = swiperInstance.slides;
      
      // Verificar que slides es iterable (puede ser Array, NodeList, etc.)
      if (!slides || typeof slides.forEach !== 'function') return;
      
      // Verificar que hay slides disponibles
      if (slides.length === 0) return;

      slides.forEach((slide) => {
        const slideElement = slide as HTMLElement;
        if (slideElement?.style) {
          slideElement.style.width = "100%";
        }
      });
    } catch (error) {
      // Registrar errores durante la inicialización de Swiper para debugging
      console.warn('Error al forzar ancho de slides en Swiper:', error);
    }
  }, []);

  const handleSwiperInit = useCallback((swiper: SwiperType) => {
    swiperRef.current = swiper;
    // Forzar width después de la inicialización usando requestAnimationFrame
    requestAnimationFrame(() => {
      forceSlideWidth(swiper);
    });
  }, [forceSlideWidth]);

  const handleSwiperUpdate = useCallback((swiper: SwiperType) => {
    // Forzar width cada vez que Swiper se actualiza
    forceSlideWidth(swiper);
  }, [forceSlideWidth]);

  return (
    <Swiper
      onSwiper={handleSwiperInit}
      onUpdate={handleSwiperUpdate}
      spaceBetween={16}
      slidesPerView="auto"
      pagination={{
        clickable: true,
        dynamicBullets: false,
      }}
      modules={[Pagination]}
      className={styles.swiper}
    >
      <SwiperSlide>
        <img src="/imgs/placa_semana.png" alt="Banner 1" />
      </SwiperSlide>
      <SwiperSlide>
        <img src="/imgs/placa_sabado.png" alt="Banner 2" />
      </SwiperSlide>
    </Swiper>
  );
};

export default Banner;
