import {
  Payment,
  PaymentVehicle,
  LocationInfo,
  PaymentAdditionalInfo,
  PaymentGroupedByVehicle,
  PaymentSummary,
  UserPayments,
} from '@/core/entities/payment.entity';
import {
  PaymentDTO,
  PaymentVehicleDTO,
  LocationInfoDTO,
  PaymentAdditionalInfoDTO,
  PaymentGroupedByVehicleDTO,
  PaymentSummaryDTO,
  GetUserPaymentsResponseDTO,
} from '@/infraestructure/interfaces/payment-response.interface';

/**
 * Mapea un DTO de información de ubicación a la entidad de dominio
 *
 * @param dto - DTO de información de ubicación
 * @returns Entidad LocationInfo
 */
export const mapLocationInfoDTOToEntity = (dto: LocationInfoDTO): LocationInfo => {
  return {
    id: dto.id,
    name: dto.name,
    code: dto.code,
    departmentId: dto.departmentId,
  };
};

/**
 * Mapea un DTO de vehículo en pago a la entidad de dominio
 *
 * @param dto - DTO de vehículo en pago
 * @returns Entidad PaymentVehicle
 */
export const mapPaymentVehicleDTOToEntity = (dto: PaymentVehicleDTO): PaymentVehicle => {
  return {
    id: dto.id,
    plate: dto.plate,
    vehicleType: dto.vehicleType,
    brand: dto.brand,
    model: dto.model,
    year: dto.year,
    displacement: dto.displacement,
    brandName: dto.brandName,
    className: dto.className,
    bodyName: dto.bodyName,
    department: dto.department ? mapLocationInfoDTOToEntity(dto.department) : undefined,
    municipality: dto.municipality ? mapLocationInfoDTOToEntity(dto.municipality) : undefined,
  };
};

/**
 * Mapea un DTO de información adicional a la entidad de dominio
 *
 * @param dto - DTO de información adicional
 * @returns Entidad PaymentAdditionalInfo
 */
export const mapPaymentAdditionalInfoDTOToEntity = (dto: PaymentAdditionalInfoDTO): PaymentAdditionalInfo => {
  return {
    ...dto,
  };
};

/**
 * Mapea un DTO de pago a la entidad de dominio
 *
 * @param dto - DTO de pago
 * @returns Entidad Payment
 */
export const mapPaymentDTOToEntity = (dto: PaymentDTO): Payment => {
  return {
    id: dto.id,
    vehicleId: dto.vehicleId,
    vehicle: mapPaymentVehicleDTOToEntity(dto.vehicle),
    paymentDate: dto.paymentDate,
    paymentMethod: dto.paymentMethod,
    amount: dto.amount,
    lateFee: dto.lateFee,
    penalty: dto.penalty,
    discount: dto.discount,
    totalAmount: dto.totalAmount,
    additionalInfo: dto.additionalInfo.map(mapPaymentAdditionalInfoDTOToEntity),
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };
};

/**
 * Mapea un DTO de resumen de pagos a la entidad de dominio
 *
 * @param dto - DTO de resumen
 * @returns Entidad PaymentSummary
 */
export const mapPaymentSummaryDTOToEntity = (dto: PaymentSummaryDTO): PaymentSummary => {
  return {
    totalPayments: dto.totalPayments,
    totalAmount: dto.totalAmount,
    vehiclesCount: dto.vehiclesCount,
  };
};

/**
 * Mapea un DTO de pagos agrupados por vehículo a la entidad de dominio
 *
 * @param dto - DTO de pagos agrupados
 * @returns Entidad PaymentGroupedByVehicle
 */
export const mapPaymentGroupedByVehicleDTOToEntity = (dto: PaymentGroupedByVehicleDTO): PaymentGroupedByVehicle => {
  return {
    vehicle: mapPaymentVehicleDTOToEntity(dto.vehicle),
    payments: dto.payments.map(mapPaymentDTOToEntity),
    totalPayments: dto.totalPayments,
    totalAmount: dto.totalAmount,
  };
};

/**
 * Mapea la respuesta DTO de user payments a la entidad de dominio
 *
 * @param dto - DTO de respuesta del servicio
 * @returns Entidad UserPayments
 */
export const mapGetUserPaymentsDTOToEntity = (dto: GetUserPaymentsResponseDTO): UserPayments => {
  return {
    payments: dto.data.payments.map(mapPaymentDTOToEntity),
    groupedByVehicle: dto.data.groupedByVehicle.map(mapPaymentGroupedByVehicleDTOToEntity),
    summary: mapPaymentSummaryDTOToEntity(dto.data.summary),
  };
};

