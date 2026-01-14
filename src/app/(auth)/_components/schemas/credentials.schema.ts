import { z } from "zod";

export const credentialsSchema = z
  .object({
    email: z
      .string()
      .min(1, "El correo electrónico es obligatorio")
      .email("Ingresa un correo electrónico válido"),
    password: z.string().min(8, "").max(50, ""),
    confirmPassword: z.string().min(1, ""),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "",
    path: ["confirmPassword"],
  });

export type CredentialsFormData = z.infer<typeof credentialsSchema>;


