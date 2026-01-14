/**
 * DTOs para las respuestas del endpoint DELETE /vehicles/:id
 */

/**
 * DTO de respuesta del endpoint DELETE /vehicles/:id
 */
export interface DeleteVehicleResponseDTO {
  status: {
    code: number;
    message: string;
  };
}

