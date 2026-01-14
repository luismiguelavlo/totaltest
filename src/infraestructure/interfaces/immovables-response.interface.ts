export interface CreateImmovableDTO {
  status: { code: number; message: string };
  data: {
    immovable: {
      id: string;
      name: string;
      immovableType: string;
      department: string;
      city: string;
      address: string;
      ownerId: string;
      createdAt: string;
      updatedAt?: string;
    };
  };
}

export interface ListImmovablesDTO {
  status: { code: number; message: string };
  data: {
    immovables: Array<{
      id: string;
      name: string;
      immovableType: string;
      departmentId?: number;
      department: string;
      municipalityId?: number;
      municipality: string; // El backend devuelve "municipality" en lugar de "city"
      city?: string; // Mantener para compatibilidad si el backend también devuelve "city"
      address: string;
      notes?: string | null;
      createdAt: string;
      updatedAt: string;
      reminders: Array<{
        id: string;
        serviceTypeId: string;
        serviceType?: {
          id: string;
          name: string;
          description: string;
          category: string;
          defaultBillingCycle: number;
        };
        dueDate: string | null;
        hasPaid: boolean;
        providerName: string | null;
        accountNumber: string | null;
        startDate: string | null;
        paidDate: string | null;
        notes: string | null;
      }>;
    }>;
  };
}

/**
 * DTO para el request de actualización de dueDate de un reminder
 */
export interface UpdateReminderDueDateRequestDTO {
  dueDate: string; // Formato: "dd-MM-yyyy" (ej: "31-12-2025")
}

/**
 * DTO para la respuesta de actualización de dueDate de un reminder
 */
export interface UpdateReminderDueDateResponseDTO {
  status: { code: number; message: string };
  data: {
    reminder: {
      id: string;
      serviceTypeId: string;
      serviceType?: {
        id: string;
        name: string;
        description: string;
        category: string;
        defaultBillingCycle: number;
      };
      dueDate: string | null;
      hasPaid: boolean;
      providerName: string | null;
      accountNumber: string | null;
      startDate: string | null;
      paidDate: string | null;
      notes: string | null;
    };
  };
}


// ====== UPDATE /immovables/:id ======
export interface UpdateImmovableRequestDTO {
  name?: string;
  immovableType?: string;
  departmentId?: number; // ID del departamento (integer from catalog)
  municipalityId?: number; // ID del municipio (integer from catalog)
  address?: string;
  notes?: string | null;
}

export interface UpdateImmovableResponseDTO {
  status: { code: number; message: string };
  data: {
    immovable: {
      id: string;
      name: string;
      immovableType: string;
      department: string;
      city: string;
      address: string;
      notes?: string | null;
      createdAt: string;
      updatedAt?: string;
    };
  };
}

// ====== DELETE /immovables/:id ======
export interface DeleteImmovableResponseDTO {
  status: { code: number; message: string };
}


