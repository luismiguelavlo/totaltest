import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "El correo electrónico es requerido")
    .email("Ingresa un correo electrónico válido")
    .max(100, "El correo electrónico es demasiado largo"),
  password: z
    .string()
    .min(1, "La contraseña es requerida"),
});

export type LoginFormData = z.infer<typeof loginSchema>;


