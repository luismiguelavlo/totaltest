import { z } from "zod";

export const locationSchema = z.object({
  department: z.number().min(1, "Debes seleccionar un departamento"),
  municipality: z.number().min(1, "Debes seleccionar un municipio"),
});

export type LocationFormData = z.infer<typeof locationSchema>;


