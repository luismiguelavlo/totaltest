import { z } from "zod";

export const emailOnlySchema = z.object({
  email: z
    .string()
    .min(1, "El correo electrónico es requerido")
    .email("Por favor ingresa un correo electrónico válido")
    .max(100, "El correo electrónico no puede exceder 100 caracteres"),
});

export type EmailOnlyFormData = z.infer<typeof emailOnlySchema>;


