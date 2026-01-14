import { CartItemSummary, MunicipalInformationData } from "@/store/cart/cartSlice";
import { PaymentDataSCI, Dispersion } from "@/store/validities/validitySlice";
import { UserProfile } from "@/core/entities/auth.entity";
import { getDepartamentalInformation } from "@/helpers/departamental-information";

/**
 * Estructura de informacionMunicipal que viene del chat de IA
 */
interface ChatMunicipalInfo {
  placa: string;
  municipio: string;
  vigencia: number;
  numeLiqui: number;
  codiFactu: string;
  totalTransito: number;
  totalConsorcio: number;
  sistemaTransito: number;
  observacion: string;
}

/**
 * Construye el objeto informacionAdicional para PaymentDataSCI
 * Extrae la lógica de ternarios anidados para mejor legibilidad
 */
const buildInformacionAdicional = (
  isGuestMode: boolean,
  userId?: string,
  billingEmail?: string
): { informacionAdicional?: Array<{ additionalProp1: string }> } => {
  // En modo invitado con billingEmail, usar el email
  if (isGuestMode && billingEmail?.trim()) {
    return {
      informacionAdicional: [{ additionalProp1: billingEmail.trim() }],
    };
  }
  
  // En modo normal (usuario logueado) con userId, usar el userId
  if (!isGuestMode && userId) {
    return {
      informacionAdicional: [{ additionalProp1: String(userId) }],
    };
  }
  
  // En cualquier otro caso, no incluir informacionAdicional
  return {};
};

/**
 * Mapea el nombre del municipio a la palabra clave correspondiente
 */
const getMunicipalityKeyword = (municipality: string): string => {
  const normalized = municipality.toUpperCase().trim();
  switch (normalized) {
    case "BUCARAMANGA":
      return "RECAUDO_TRANSITO_BUCARAMANGA";
    case "GIRON":
      return "RECAUDO_TRANSITO_GIRON";
    case "FLORIDABLANCA":
      return "RECAUDO_TRANSITO_FLORIDABLANCA";
    case "BARRANCABERMEJA":
      return "RECAUDO_TRANSITO_BARRANCABERMEJA";
    default:
      // Si no hay match, usar un formato genérico
      return `RECAUDO_TRANSITO_${normalized.replace(/\s+/g, "_")}`;
  }
};

/**
 * Construye el array de dispersion a partir de los datos de informacionMunicipal.
 * 
 * ✨ PRIORIDAD: Si las dispersiones originales de la API están disponibles, se usan esas.
 * Si no, se construyen manualmente como fallback (compatibilidad hacia atrás).
 */
const buildDispersionFromMunicipalInfo = (
  municipalInfo: MunicipalInformationData[]
): Dispersion[] => {
  const dispersion: Dispersion[] = [];

  municipalInfo.forEach((info) => {
    // ✨ PRIORIDAD 1: Usar dispersiones originales de la API si están disponibles
    if (info.dispersion && Array.isArray(info.dispersion) && info.dispersion.length > 0) {
      // Usar las dispersiones originales tal como vienen de la API
      dispersion.push(...info.dispersion);
      return; // Continuar con el siguiente item
    }

    // ✨ PRIORIDAD 2: Fallback - Construir dispersión manualmente (compatibilidad hacia atrás)
    const keyword = getMunicipalityKeyword(info.registrationMunicipality);
    
    // Calcular el valor total: totalTransito + sistemaTransito
    const valorTotal = info.totalTransit + info.transitSystem;
    
    // Item 1: Recaudo de tránsito (incluye sistemaTransito sumado)
    dispersion.push({
      palabraClave: keyword,
      referencia: info.invoiceCode ?? "",
      liquidacion: info.liquidationNumber.toString(),
      entityCode: "",
      serviceCode: "",
      valor: valorTotal.toString(),
      impuesto: "0",
      descripcion: `NOTIFICACION TRANSITO ${info.registrationMunicipality.toUpperCase()} GENERADO DE TOTAL (PLACA: ${info.plate} VIGENCIA: ${info.validity})`,
    });

    // Item 2: Consorcio (si existe)
    if (info.totalConsortium > 0) {
      const consorcioKeyword = `RECAUDO_CONSORCIO_${info.registrationMunicipality.toUpperCase().replace(/\s+/g, "_")}`;
      dispersion.push({
        palabraClave: consorcioKeyword,
        referencia: info.invoiceCode ?? "",
        liquidacion: info.liquidationNumber.toString(),
        entityCode: "",
        serviceCode: "",
        valor: info.totalConsortium.toString(),
        impuesto: "0",
        descripcion: `CONSORCIO ${info.registrationMunicipality.toUpperCase()} GENERADO DE TOTAL (PLACA: ${info.plate} VIGENCIA: ${info.validity})`,
      });
    }
  });

  return dispersion;
};

/**
 * Construye PaymentDataSCI a partir de los items del carrito y el perfil del usuario
 * @param isGuestMode - Si es true, se incluirá informacionAdicional con billingEmail en additionalProp1
 * @param billingEmail - Correo de facturación para modo invitado (se incluye en additionalProp1)
 */
export const buildPaymentDataSCI = (
  items: CartItemSummary[],
  userProfile: UserProfile,
  total: number,
  codigoBanco: string = "PSE",
  isGuestMode: boolean = false,
  billingEmail?: string
): PaymentDataSCI | null => {
  // Filtrar solo items de Tran. Municipal que tengan datos completos
  const tranMunicipalItems = items.filter(
    (item) =>
      item.name === "Tran. Municipal" &&
      item.municipalInformation &&
      item.municipalInformation.length > 0 &&
      item.idParametro &&
      item.idCliente
  );

  if (tranMunicipalItems.length === 0) {
    return null;
  }

  // Usar el primer item para obtener idParametro e idCliente (deben ser iguales para todos)
  const firstItem = tranMunicipalItems[0];
  if (!firstItem.idParametro || !firstItem.idCliente) {
    return null;
  }

  // Construir array de dispersion combinando todos los items
  const dispersion: Dispersion[] = [];
  tranMunicipalItems.forEach((item) => {
    if (item.municipalInformation) {
      const itemDispersion = buildDispersionFromMunicipalInfo(item.municipalInformation);
      dispersion.push(...itemDispersion);
    }
  });

  // ✨ En modo invitado, usar billingEmail para el campo email si está disponible
  const emailToUse = isGuestMode && billingEmail?.trim() 
    ? billingEmail.trim() 
    : (userProfile.email ?? "");

  // Construir informacionAdicional
  const informacionAdicional = buildInformacionAdicional(isGuestMode, userProfile.id, billingEmail);

  // Construir PaymentDataSCI
  const paymentData: PaymentDataSCI = {
    idParametro: firstItem.idParametro,
    idCliente: firstItem.idCliente,
    referencia: `REF-${Date.now()}`,
    descripcionPago: "Pago de Tránsito Municipal",
    nombrePagador: userProfile.fullName ?? "",
    tipoPagador: "persona",
    tipoIdentificacion: userProfile.documentType ?? "CC",
    identificacion: userProfile.documentNumber ?? "",
    email: emailToUse,
    telefono: userProfile.phoneNumber ?? "",
    valorTotal: total.toString(),
    iva: "0",
    codigoBanco: codigoBanco,
    dispersion: dispersion,
    // ✨ En modo invitado, incluir informacionAdicional con billingEmail en additionalProp1
    // En modo normal (usuario logueado), incluir informacionAdicional con userId en additionalProp1
    ...informacionAdicional,
  };

  return paymentData;
};

/**
 * Mapea los datos de informacionMunicipal del chat a MunicipalInformationData
 */
const mapChatTaxDataToMunicipalInfo = (
  informacionMunicipal: ChatMunicipalInfo[]
): MunicipalInformationData[] => {
  return informacionMunicipal.map((item) => ({
    validity: item.vigencia,
    liquidationNumber: item.numeLiqui,
    invoiceCode: item.codiFactu,
    totalTransit: item.totalTransito,
    totalConsortium: item.totalConsorcio,
    transitSystem: item.sistemaTransito,
    plate: item.placa,
    registrationMunicipality: item.municipio.toUpperCase().trim(), // Normalizar a mayúsculas
    observation: item.observacion ?? "",
  }));
};

/**
 * Mapea el municipio a su departamento correspondiente
 */
const getDepartmentFromMunicipality = (municipality: string): string | null => {
  const normalized = municipality.toUpperCase().trim();
  
  // Municipios de Santander
  const santanderMunicipalities = [
    "BUCARAMANGA",
    "GIRON",
    "FLORIDABLANCA",
    "PIEDECUESTA",
    "BARRANCABERMEJA",
    "SAN GIL",
    "SOCORRO",
    "BARBOSA",
  ];
  
  // Municipios de La Guajira
  const guajiraMunicipalities = [
    "RIOHACHA",
    "MAICAO",
    "URIBIA",
    "MANAURE",
  ];
  
  if (santanderMunicipalities.includes(normalized)) {
    return "santander";
  }
  
  if (guajiraMunicipalities.includes(normalized)) {
    return "guajira";
  }
  
  // Si no se encuentra, retornar null
  return null;
};

/**
 * Construye PaymentDataSCI a partir de taxData del chat y el perfil del usuario
 * @param isGuestMode - Si es true, no se incluirá informacionAdicional con userId
 */
export const buildPaymentDataSCIFromTaxData = (
  taxData: { informacionMunicipal: ChatMunicipalInfo[] },
  userProfile: UserProfile,
  codigoBanco: string = "PSE",
  isGuestMode: boolean = false
): PaymentDataSCI | null => {
  if (!taxData.informacionMunicipal || taxData.informacionMunicipal.length === 0) {
    return null;
  }

  // Obtener el municipio del primer item (todos deberían ser del mismo municipio)
  const firstMunicipality = taxData.informacionMunicipal[0].municipio;
  const department = getDepartmentFromMunicipality(firstMunicipality);
  
  if (!department) {
    return null;
  }

  // Obtener información del departamento
  const deptInfo = getDepartamentalInformation(department);
  
  if (!deptInfo?.idParametro || !deptInfo?.id_client_sci) {
    return null;
  }

  // Mapear informacionMunicipal a MunicipalInformationData
  const municipalInfo = mapChatTaxDataToMunicipalInfo(taxData.informacionMunicipal);
  
  // Construir array de dispersion
  const dispersion = buildDispersionFromMunicipalInfo(municipalInfo);

  // Calcular valor total sumando todas las vigencias
  const valorTotal = taxData.informacionMunicipal.reduce((sum, item) => {
    return sum + item.totalTransito + item.totalConsorcio + item.sistemaTransito;
  }, 0);

  // Construir PaymentDataSCI
  const paymentData: PaymentDataSCI = {
    idParametro: deptInfo.idParametro,
    idCliente: deptInfo.id_client_sci,
    referencia: `REF-${Date.now()}`,
    descripcionPago: "Pago de Tránsito Municipal",
    nombrePagador: userProfile.fullName ?? "",
    tipoPagador: "persona",
    tipoIdentificacion: userProfile.documentType ?? "CC",
    identificacion: userProfile.documentNumber ?? "",
    email: userProfile.email ?? "",
    telefono: userProfile.phoneNumber ?? "",
    valorTotal: valorTotal.toString(),
    iva: "0",
    codigoBanco: codigoBanco,
    dispersion: dispersion,
    // ✨ En modo invitado, no incluir informacionAdicional
    // En modo normal (usuario logueado), incluir informacionAdicional con userId en additionalProp1
    ...buildInformacionAdicional(isGuestMode, userProfile.id),
  };

  return paymentData;
};

