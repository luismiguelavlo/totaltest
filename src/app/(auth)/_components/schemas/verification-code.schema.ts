import { z } from "zod";

export const verificationCodeSchema = (len: number = 6) =>
  z.object({
    code: z
      .string()
      .length(len, `El código debe tener exactamente ${len} dígitos`)
      .regex(/^\d+$/, "El código solo puede contener números"),
  });

export type VerificationCodeFormData = z.infer<ReturnType<typeof verificationCodeSchema>>;


