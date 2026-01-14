import { MunicipalInformationData } from '@/store/cart/cartSlice';
import { TransitDebtEntity } from '@/core/use-cases/transit/search-transit-debt.use-case';
import { Dispersion } from '@/store/validities/validitySlice';

/**
 * Mapea una dispersión de la API (formato con mayúsculas) al formato Dispersion (camelCase)
 * @param apiDispersion - Dispersión en formato de la API
 * @returns Dispersión en formato interno
 */
const mapApiDispersionToDispersion = (apiDispersion: {
  PalabraClave?: string;
  Referencia?: string;
  Liquidacion?: string;
  Valor?: string;
  Impuesto?: string;
  Descripcion?: string;
}): Dispersion => {
  return {
    palabraClave: apiDispersion.PalabraClave ?? '',
    referencia: apiDispersion.Referencia ?? '',
    liquidacion: apiDispersion.Liquidacion ?? '',
    entityCode: '', // No viene en la API de tránsito
    serviceCode: '', // No viene en la API de tránsito
    valor: apiDispersion.Valor ?? '0',
    impuesto: apiDispersion.Impuesto ?? '0',
    descripcion: apiDispersion.Descripcion ?? '',
  };
};

/**
 * Mapea la respuesta de Tránsito (`TransitDebtEntity`) al formato
 * `MunicipalInformationData[]` que espera el flujo de checkout SCI.
 *
 * Importante:
 * - Trabajamos sobre `owner.detalle` / `raw.propietario.detalle` / `raw.deudas`.
 * - Preserva las dispersiones originales de la API cuando están disponibles.
 * - Solo usamos campos funcionales, sin tocar credenciales.
 *
 * @param transitDebt - Respuesta de la API de Tránsito
 * @returns Array de información municipal formateada para checkout
 */
export const mapTransitDebtToMunicipalInformation = (
  transitDebt: TransitDebtEntity | null | undefined
): MunicipalInformationData[] => {
  if (!transitDebt) {
    return [];
  }

  const raw = transitDebt.raw;
  const owner = transitDebt.owner ?? raw.propietario;

  // Intentar obtener detalles desde owner.detalle primero
  let detalles: unknown[] = owner && Array.isArray(owner.detalle) ? owner.detalle : [];

  // Si no hay detalles en owner.detalle, intentar desde raw.deudas
  if (!detalles.length && Array.isArray(raw.deudas) && raw.deudas.length > 0) {
    detalles = raw.deudas.filter((d: unknown) => d !== null && d !== undefined);
  }

  if (!detalles.length) {
    return [];
  }

  const municipioRegistro = raw.municipio ?? owner?.municipio ?? transitDebt.vehicle?.municipio ?? '';

  const result = detalles.map((detalle: unknown): MunicipalInformationData => {
    const d = detalle as Record<string, unknown>;

    // Campos según estructura real de la API de Tránsito
    const vigencia = Number(d.vigencia) || Number(d.vige_liqui) || Number(d.vigeLiqui) || 0;

    const numeLiqui =
      Number(d.numeroLiquidacion) || Number(d.nume_liqui) || Number(d.numeLiqui) || Number(d.nume_liquidacion) || 0;

    const codigoFacturaValue = d.codigoFactura ?? d.codi_factu ?? d.codiFactu ?? d.codi_conce ?? '';
    const codigoFactura =
      typeof codigoFacturaValue === 'string' || typeof codigoFacturaValue === 'number'
        ? String(codigoFacturaValue)
        : '';

    const totalTransito =
      Number(d.valorTotal) ||
      Number(d.totalValorTransito) ||
      Number(d.total_transito) ||
      Number(d.totalValor) ||
      Number(d.total) ||
      0;

    const valorConsorcio = Number(d.valorConsorcio ?? 0) || 0;
    const valorSistematizacion = Number(d.valorSistematizacion ?? d.valorSistema ?? 0) || 0;

    const placaDetalle: string = (d.placa ?? owner?.placa ?? transitDebt.vehicle?.placa ?? '') as string;

    const descripcionConceptoValue = d.descripcion ?? d.desc_conce ?? d.descConce ?? '';
    const descripcionConcepto =
      typeof descripcionConceptoValue === 'string' || typeof descripcionConceptoValue === 'number'
        ? String(descripcionConceptoValue)
        : '';

    // ✨ Mapear dispersiones originales de la API si están disponibles
    let dispersion: Dispersion[] | undefined = undefined;
    if (Array.isArray(d.dispersion) && d.dispersion.length > 0) {
      dispersion = d.dispersion
        .filter((disp: unknown) => disp !== null && disp !== undefined)
        .map((disp: unknown) => mapApiDispersionToDispersion(disp as Record<string, unknown>));
    }

    return {
      validity: vigencia,
      liquidationNumber: numeLiqui,
      invoiceCode: codigoFactura,
      totalTransit: totalTransito,
      totalConsortium: valorConsorcio,
      transitSystem: valorSistematizacion,
      plate: placaDetalle,
      registrationMunicipality: municipioRegistro ? municipioRegistro.toUpperCase().trim() : '',
      observation: descripcionConcepto,
      // ✨ Incluir dispersiones originales de la API
      dispersion,
    };
  });

  return result;
};
