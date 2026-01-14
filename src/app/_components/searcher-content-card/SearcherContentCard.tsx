"use client";
import styles from "./SearcherContentCard.module.scss";
import { MunicipalInformation, DepartmentalInformation, DepartmentalInformationDTO } from "@/core/entities/validity.entity";
import {
  sumInterest,
  sumPenalty,
  sumValidTotals,
  countValiditiesWithDiscount,
  sumDiscount,
  sumTaxAndSystem,
  sumTransitIfActive,
} from "@/helpers/calculator-amounts";
import {
  removeValidity,
  removeValidityMunicipality,
  setPaymentSumary,
  setTotalValidities,
  setValiditiesDepartmental,
} from "@/store";
import React, { useState, useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  selectValidityEntities,
  selectValiditiesMunicipalities,
} from "@/store/validities/validitySlice.selectors";
import MunicipalTaxCard from "../municipal-tax-card/MunicipalTaxCard";
import SearcherCard from "../searcher-card/SearcherCard";
import { useSearchParams } from "next/navigation";
import { ANIMATION_CONFIG } from "@/app/lib/constants";

interface ItemsToRemove {
  departmental: { validity: number; plate: string }[];
  municipal: string[];
}

const SPECIAL_MUNICIPALITIES: { [key: string]: string } = {
  giron: "Girón",
};

export default function SearcherContentCard() {
  // Usar selectores memoizados para obtener entidades con métodos
  const validities = useSelector(selectValidityEntities);
  const validitiesMunicipalities = useSelector(selectValiditiesMunicipalities);

  const searchParams = useSearchParams();
  const departmentName = searchParams.get("departmentName");

  const dispatch = useDispatch();
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]);

  const [itemsToRemove, setItemsToRemove] = useState<ItemsToRemove>({
    departmental: [],
    municipal: [],
  });

  // Cleanup de timeouts al desmontar el componente
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(clearTimeout);
    };
  }, []);

  // New function to recalculate payment summary
  const recalculatePaymentSummary = (
    departmentalInformation: DepartmentalInformation[],
    updatedMunicipalities?: MunicipalInformation[][]
  ) => {
    const municipalitiesToUse =
      updatedMunicipalities ?? validitiesMunicipalities;

    const municipalCount = municipalitiesToUse.reduce(
      (total, group) => total + group.length,
      0
    );

    dispatch(
      setTotalValidities(departmentalInformation.length + municipalCount)
    );

    const taxAndSystematization = sumTaxAndSystem(departmentalInformation);

    const totalTransit = sumTransitIfActive(municipalitiesToUse);

    const interests = sumInterest(departmentalInformation);
    const penalty = sumPenalty(departmentalInformation);
    const discount = sumDiscount(departmentalInformation);
    const totalAmountToPay =
      sumValidTotals(departmentalInformation) + totalTransit;
    const quantityValiditiesWithDiscount = countValiditiesWithDiscount(
      departmentalInformation
    );

    dispatch(
      setPaymentSumary({
        vehicleTax: taxAndSystematization,
        municipalTransit: totalTransit,
        latePaymentInterest: interests,
        sanction: penalty,
        discount: discount,
        total: totalAmountToPay,
        quantityVehiclesTax: departmentalInformation.length,
        quantityMunicipalTransit: municipalCount,
        quantityDiscount: quantityValiditiesWithDiscount,
      })
    );
  };

  // ===== FUNCIONES AUXILIARES PARA handleDelete =====

  /**
   * Verifica si un item debe ser removido de la lista de items a remover
   */
  const shouldRemoveItem = (item: { validity: number; plate: string }, validityId: number, plate: string): boolean => {
    return item.validity === validityId && item.plate === plate;
  };

  /**
   * Obtiene las validades actualizadas después de remover una
   */
  const getUpdatedValidities = (validityId: number, plate: string): DepartmentalInformation[] => {
    return validities.departmentalInformation.filter(
      (v) => !(v.validity === validityId && v.plate === plate)
    );
  };

  /**
   * Procesa la eliminación de una validez departamental
   */
  const processDepartmentalRemoval = (validityId: number, plate: string): void => {
    dispatch(removeValidity({ validity: validityId, plate }));

    const updatedValidities = getUpdatedValidities(validityId, plate);
    const updatedDTOs: DepartmentalInformationDTO[] = updatedValidities.map(v => v.toDTO());
    dispatch(setValiditiesDepartmental(updatedDTOs));

    recalculatePaymentSummary(updatedValidities);

    setItemsToRemove((prev) => ({
      ...prev,
      departmental: prev.departmental.filter(
        (item) => !shouldRemoveItem(item, validityId, plate)
      ),
    }));
  };

  const handleDelete = (validityId: number, plate: string) => {
    setItemsToRemove((prev) => ({
      ...prev,
      departmental: [...prev.departmental, { validity: validityId, plate }],
    }));

    const timeoutId = setTimeout(() => {
      processDepartmentalRemoval(validityId, plate);
    }, ANIMATION_CONFIG.CARD_EXIT_DURATION_MS);

    timeoutRefs.current.push(timeoutId);
  };

  // ===== FUNCIONES AUXILIARES PARA handleDeleteMunicipality =====

  /**
   * Obtiene los municipios actualizados después de remover uno
   */
  const getUpdatedMunicipalities = (plate: string): MunicipalInformation[][] => {
    return validitiesMunicipalities.filter(
      (group) => group[0].plate !== plate
    );
  };

  /**
   * Procesa la eliminación de un municipio
   */
  const processMunicipalRemoval = (plate: string): void => {
    dispatch(removeValidityMunicipality(plate));

    const updatedMunicipalities = getUpdatedMunicipalities(plate);
    recalculatePaymentSummary(
      validities.departmentalInformation,
      updatedMunicipalities
    );

    setItemsToRemove((prev) => ({
      ...prev,
      municipal: prev.municipal.filter((id) => id !== plate),
    }));
  };

  // Handle municipal validity removal
  const handleDeleteMunicipality = (plate: string) => {
    setItemsToRemove((prev) => ({
      ...prev,
      municipal: [...prev.municipal, plate],
    }));

    const timeoutId = setTimeout(() => {
      processMunicipalRemoval(plate);
    }, ANIMATION_CONFIG.CARD_EXIT_DURATION_MS);

    timeoutRefs.current.push(timeoutId);
  };

  const getTitleValidityDepartment = (
    validity: DepartmentalInformation
  ): string => {
    return `Imp. Vehicular - ${capitalize(departmentName ?? "")}`;
  };

  function capitalize(text: string): string {
    if (!text) return "";

    const normalizedText = text.toLowerCase();

    // Verificar si es un caso especial
    if (normalizedText in SPECIAL_MUNICIPALITIES) {
      return SPECIAL_MUNICIPALITIES[normalizedText];
    }

    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  // ===== FUNCIONES AUXILIARES PARA RENDERIZADO =====

  /**
   * Verifica si un item departamental está marcado para remover
   */
  const isDepartmentalItemRemoving = (validity: DepartmentalInformation): boolean => {
    return itemsToRemove.departmental.some(
      (item) => shouldRemoveItem(item, validity.validity, validity.plate)
    );
  };

  /**
   * Obtiene la clase CSS para la animación de salida cuando se está removiendo
   */
  const getRemovingAnimationClass = (): string => {
    return "animate__animated animate__backOutRight";
  };

  /**
   * Obtiene la clase CSS para el estado normal (sin animación)
   */
  const getNormalAnimationClass = (): string => {
    return "";
  };

  /**
   * Renderiza una tarjeta de validez departamental
   */
  const renderDepartmentalCard = (validity: DepartmentalInformation) => {
    const isRemoving = isDepartmentalItemRemoving(validity);
    const hasObservation = validity.observation && validity.observation.length > 0;
    const animationClass = isRemoving ? getRemovingAnimationClass() : getNormalAnimationClass();

    return (
      <div
        key={validity.plate + validity.validity}
        className={`${styles.cardWrapper} ${animationClass}`}
        style={{ animationDuration: ANIMATION_CONFIG.CARD_EXIT_DURATION_CSS }}
      >
        <SearcherCard
          title={getTitleValidityDepartment(validity)}
          amount={hasObservation ? null : validity.total}
          year={validity.validity}
          identifier={validity.plate}
          onDelete={() => handleDelete(validity.validity, validity.plate)}
          observation={validity.observation}
        />
      </div>
    );
  };

  /**
   * Renderiza una tarjeta de validez municipal
   */
  const renderMunicipalCard = (validity: MunicipalInformation[]) => {
    const isRemoving = itemsToRemove.municipal.includes(validity[0].plate);
    const animationClass = isRemoving ? getRemovingAnimationClass() : getNormalAnimationClass();

    return (
      <div
        key={validity[0].invoiceCode ?? validity[0].plate}
        className={`${styles.cardWrapper} ${animationClass}`}
        style={{ animationDuration: ANIMATION_CONFIG.CARD_EXIT_DURATION_CSS }}
      >
        <MunicipalTaxCard
          title={`Tránsito Municipal - ${capitalize(validity[0].registrationMunicipality)}`}
          identifier={validity[0].plate}
          onDelete={() => handleDeleteMunicipality(validity[0].plate)}
          validities={validity}
        />
      </div>
    );
  };

  return (
    <section className={styles.searcherContentCardContainer}>
      {validitiesMunicipalities.map(renderMunicipalCard)}
      {validities.departmentalInformation.map(renderDepartmentalCard)}
    </section>
  );
}
