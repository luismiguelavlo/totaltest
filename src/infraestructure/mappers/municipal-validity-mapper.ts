import { MunicipalValidityInfo } from "@/core/entities/vehicle.entity";
import { MunicipalInformationData } from "@/store/cart/cartSlice";

/**
 * Mapea MunicipalValidityInfo[] a MunicipalInformationData[]
 * para usar en el flujo de checkout y cache de validities
 */
export const mapMunicipalValiditiesToMunicipalInformation = (
  validities: MunicipalValidityInfo[]
): MunicipalInformationData[] => {
  return validities.map((validity): MunicipalInformationData => ({
    validity: validity.validity,
    liquidationNumber: validity.liquidationNumber,
    invoiceCode: validity.invoiceCode,
    totalTransit: validity.totalTransit,
    totalConsortium: validity.totalConsortium,
    transitSystem: validity.transitSystem,
    plate: validity.plate,
    registrationMunicipality: validity.registrationMunicipality.toUpperCase().trim(),
    observation: validity.observation,
  }));
};

