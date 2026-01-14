import { ResendOtpResult } from "@/core/entities/auth.entity";
import { ResendRegisterOtpResponseDTO } from "@/infraestructure/interfaces/resend-register-otp-response.interface";

/**
 * Mapea la respuesta del reenvío de OTP de registro a la entidad de dominio
 */
export const mapResendRegisterOtpDTOToEntity = (
  dto: ResendRegisterOtpResponseDTO
): ResendOtpResult => {
  return {
    success: true,
    message: dto.message,
  };
};

