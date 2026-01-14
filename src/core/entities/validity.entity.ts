/**
 * Domain Entities for Vehicle Tax Validity Management
 *
 * This module contains the core domain entities that represent the business
 * concepts related to vehicle tax validity, including departmental and
 * municipal tax information.
 *
 * @module DomainEntities
 * @author Luis Miguel Avendaño
 * @since 1.0.0
 */

/**
 * Represents departmental tax information for a vehicle
 *
 * This entity contains all the information related to departmental taxes
 * including registration details, tax calculations, penalties, and payment
 * information.
 *
 * @example
 * ```typescript
 * const deptInfo = new DepartmentalInformation(
 *   "ABC123",
 *   2023,
 *   2024,
 *   "11001",
 *   "11",
 *   "Bogotá",
 *   "Cundinamarca",
 *   50000000,
 *   2500000,
 *   50000,
 *   15000,
 *   100000,
 *   25000,
 *   7500,
 *   2625000,
 *   1,
 *   2625000,
 *   "11001",
 *   "11",
 *   "Bogotá",
 *   "Cundinamarca",
 *   1250000,
 *   1375000,
 *   "2024-12-31",
 *   "Vigente"
 * );
 * ```
 */
export class DepartmentalInformation {
  /**
   * Creates a new DepartmentalInformation instance
   *
   * @param plate - Vehicle license plate number
   * @param declaration - Declaration year (null if not applicable)
   * @param validity - Tax validity year
   * @param registrationMunicipalityCode - Municipality code where vehicle is registered
   * @param registrationDepartmentCode - Department code where vehicle is registered
   * @param registrationMunicipality - Municipality name where vehicle is registered
   * @param registrationDepartment - Department name where vehicle is registered
   * @param appraisedValue - Vehicle appraised value for tax calculation
   * @param tax - Base tax amount
   * @param penalty - Penalty amount (null if not applicable)
   * @param interest - Interest amount (null if not applicable)
   * @param discount - Discount amount applied
   * @param penaltyDiscount - Penalty discount (null if not applicable)
   * @param interestDiscount - Interest discount (null if not applicable)
   * @param balanceToPay - Remaining balance to pay (null if not applicable)
   * @param system - System identifier
   * @param total - Total amount to pay (null if not applicable)
   * @param destinationMunicipalityCode - Destination municipality code
   * @param destinationDepartmentCode - Destination department code
   * @param destinationMunicipality - Destination municipality name
   * @param destinationDepartment - Destination department name
   * @param municipalityValue - Municipality tax value (null if not applicable)
   * @param departmentValue - Department tax value (null if not applicable)
   * @param dueDate - Tax due date in YYYY-MM-DD format
   * @param observation - Additional observations or notes
   */
  constructor(
    public plate: string,
    public declaration: number | null,
    public validity: number,
    public registrationMunicipalityCode: string,
    public registrationDepartmentCode: string,
    public registrationMunicipality: string,
    public registrationDepartment: string,
    public appraisedValue: number,
    public tax: number,
    public penalty: number | null,
    public interest: number | null,
    public discount: number,
    public penaltyDiscount: number | null,
    public interestDiscount: number | null,
    public balanceToPay: number | null,
    public system: number,
    public total: number | null,
    public destinationMunicipalityCode: string,
    public destinationDepartmentCode: string,
    public destinationMunicipality: string,
    public destinationDepartment: string,
    public municipalityValue: number | null,
    public departmentValue: number | null,
    public dueDate: string,
    public observation: string
  ) {}

  /**
   * Calculates the total amount to pay including all charges and discounts
   *
   * @returns The calculated total amount
   * @example
   * ```typescript
   * const total = deptInfo.calculateTotal(); // 2625000
   * ```
   */
  calculateTotal(): number {
    const baseAmount = this.tax + (this.penalty ?? 0) + (this.interest ?? 0);
    const totalDiscount =
      this.discount +
      (this.penaltyDiscount ?? 0) +
      (this.interestDiscount ?? 0);
    return Math.max(0, baseAmount - totalDiscount);
  }

  /**
   * Checks if the tax is overdue based on the due date
   *
   * @returns True if the tax is overdue, false otherwise
   * @example
   * ```typescript
   * const isOverdue = deptInfo.isOverdue(); // true/false
   * ```
   */
  isOverdue(): boolean {
    const dueDate = new Date(this.dueDate);
    const today = new Date();
    return dueDate < today;
  }

  /**
   * Gets the number of days overdue
   *
   * @returns Number of days overdue, 0 if not overdue
   * @example
   * ```typescript
   * const daysOverdue = deptInfo.getDaysOverdue(); // 15
   * ```
   */
  getDaysOverdue(): number {
    if (!this.isOverdue()) return 0;
    const dueDate = new Date(this.dueDate);
    const today = new Date();
    const diffTime = today.getTime() - dueDate.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Converts this instance to a plain DTO object for Redux state storage
   *
   * @returns Plain object representation of this instance
   * @example
   * ```typescript
   * const dto = deptInfo.toDTO();
   * dispatch(setValiditiesDepartmental([dto]));
   * ```
   */
  toDTO(): DepartmentalInformationDTO {
    return {
      plate: this.plate,
      declaration: this.declaration,
      validity: this.validity,
      registrationMunicipalityCode: this.registrationMunicipalityCode,
      registrationDepartmentCode: this.registrationDepartmentCode,
      registrationMunicipality: this.registrationMunicipality,
      registrationDepartment: this.registrationDepartment,
      appraisedValue: this.appraisedValue,
      tax: this.tax,
      penalty: this.penalty,
      interest: this.interest,
      discount: this.discount,
      penaltyDiscount: this.penaltyDiscount,
      interestDiscount: this.interestDiscount,
      balanceToPay: this.balanceToPay,
      system: this.system,
      total: this.total,
      destinationMunicipalityCode: this.destinationMunicipalityCode,
      destinationDepartmentCode: this.destinationDepartmentCode,
      destinationMunicipality: this.destinationMunicipality,
      destinationDepartment: this.destinationDepartment,
      municipalityValue: this.municipalityValue,
      departmentValue: this.departmentValue,
      dueDate: this.dueDate,
      observation: this.observation,
    };
  }

  /**
   * Creates a DepartmentalInformation instance from a DTO
   *
   * @param dto - Plain object DTO from Redux state
   * @returns New DepartmentalInformation instance with entity methods
   * @example
   * ```typescript
   * const entity = DepartmentalInformation.fromDTO(dto);
   * const total = entity.calculateTotal();
   * ```
   */
  static fromDTO(dto: DepartmentalInformationDTO): DepartmentalInformation {
    return new DepartmentalInformation(
      dto.plate,
      dto.declaration,
      dto.validity,
      dto.registrationMunicipalityCode,
      dto.registrationDepartmentCode,
      dto.registrationMunicipality,
      dto.registrationDepartment,
      dto.appraisedValue,
      dto.tax,
      dto.penalty,
      dto.interest,
      dto.discount,
      dto.penaltyDiscount,
      dto.interestDiscount,
      dto.balanceToPay,
      dto.system,
      dto.total,
      dto.destinationMunicipalityCode,
      dto.destinationDepartmentCode,
      dto.destinationMunicipality,
      dto.destinationDepartment,
      dto.municipalityValue,
      dto.departmentValue,
      dto.dueDate,
      dto.observation
    );
  }
}

/**
 * DTO (Data Transfer Object) for DepartmentalInformation
 *
 * Plain object representation of DepartmentalInformation for Redux state.
 * All fields are serializable (no class instances, no Date objects).
 *
 * @see DepartmentalInformation - The entity class this DTO represents
 */
export interface DepartmentalInformationDTO {
  plate: string;
  declaration: number | null;
  validity: number;
  registrationMunicipalityCode: string;
  registrationDepartmentCode: string;
  registrationMunicipality: string;
  registrationDepartment: string;
  appraisedValue: number;
  tax: number;
  penalty: number | null;
  interest: number | null;
  discount: number;
  penaltyDiscount: number | null;
  interestDiscount: number | null;
  balanceToPay: number | null;
  system: number;
  total: number | null;
  destinationMunicipalityCode: string;
  destinationDepartmentCode: string;
  destinationMunicipality: string;
  destinationDepartment: string;
  municipalityValue: number | null;
  departmentValue: number | null;
  dueDate: string;
  observation: string;
}

/**
 * Represents municipal tax information for a vehicle
 *
 * This entity contains all the information related to municipal taxes
 * including transit taxes, consortium fees, and municipal registration details.
 *
 * @example
 * ```typescript
 * const municipalInfo = new MunicipalInformation(
 *   2024,
 *   12345,
 *   "FAC001",
 *   500000,
 *   250000,
 *   1,
 *   "ABC123",
 *   "Bogotá",
 *   "Vigente"
 * );
 * ```
 */
export class MunicipalInformation {
  /**
   * Creates a new MunicipalInformation instance
   *
   * @param validity - Tax validity year
   * @param liquidationNumber - Liquidation number for the tax
   * @param invoiceCode - Invoice or billing code
   * @param totalTransit - Total transit tax amount
   * @param totalConsortium - Total consortium fee amount
   * @param transitSystem - Transit system identifier
   * @param plate - Vehicle license plate number
   * @param registrationMunicipality - Municipality where vehicle is registered
   * @param observation - Additional observations or notes
   */
  constructor(
    public validity: number,
    public liquidationNumber: number,
    public invoiceCode: string,
    public totalTransit: number,
    public totalConsortium: number,
    public transitSystem: number,
    public plate: string,
    public registrationMunicipality: string,
    public observation: string
  ) {}

  /**
   * Calculates the total municipal tax amount
   * 
   * Includes totalTransit, transitSystem (sistemaTransito), and totalConsortium
   *
   * @returns The total municipal tax amount including transit system fees
   * @example
   * ```typescript
   * const total = municipalInfo.calculateTotal(); // 750000
   * ```
   */
  calculateTotal(): number {
    return this.totalTransit + this.transitSystem + this.totalConsortium;
  }

  /**
   * Checks if the municipal tax is active for the current year
   *
   * @returns True if the tax is active for current year, false otherwise
   * @example
   * ```typescript
   * const isActive = municipalInfo.isActiveForCurrentYear(); // true/false
   * ```
   */
  isActiveForCurrentYear(): boolean {
    const currentYear = new Date().getFullYear();
    return this.validity === currentYear;
  }

  /**
   * Converts this instance to a plain DTO object for Redux state storage
   *
   * @returns Plain object representation of this instance
   * @example
   * ```typescript
   * const dto = municipalInfo.toDTO();
   * dispatch(setValiditiesMunicipalities([[dto]]));
   * ```
   */
  toDTO(): MunicipalInformationDTO {
    return {
      validity: this.validity,
      liquidationNumber: this.liquidationNumber,
      invoiceCode: this.invoiceCode,
      totalTransit: this.totalTransit,
      totalConsortium: this.totalConsortium,
      transitSystem: this.transitSystem,
      plate: this.plate,
      registrationMunicipality: this.registrationMunicipality,
      observation: this.observation,
    };
  }

  /**
   * Creates a MunicipalInformation instance from a DTO
   *
   * @param dto - Plain object DTO from Redux state
   * @returns New MunicipalInformation instance with entity methods
   * @example
   * ```typescript
   * const entity = MunicipalInformation.fromDTO(dto);
   * const total = entity.calculateTotal();
   * ```
   */
  static fromDTO(dto: MunicipalInformationDTO): MunicipalInformation {
    return new MunicipalInformation(
      dto.validity,
      dto.liquidationNumber,
      dto.invoiceCode,
      dto.totalTransit,
      dto.totalConsortium,
      dto.transitSystem,
      dto.plate,
      dto.registrationMunicipality,
      dto.observation
    );
  }
}

/**
 * DTO (Data Transfer Object) for MunicipalInformation
 *
 * Plain object representation of MunicipalInformation for Redux state.
 * All fields are serializable (no class instances, no Date objects).
 *
 * @see MunicipalInformation - The entity class this DTO represents
 */
export interface MunicipalInformationDTO {
  validity: number;
  liquidationNumber: number;
  invoiceCode: string;
  totalTransit: number;
  totalConsortium: number;
  transitSystem: number;
  plate: string;
  registrationMunicipality: string;
  observation: string;
}

/**
 * Represents the complete validity information for a vehicle
 *
 * This entity aggregates both departmental and municipal tax information
 * for a vehicle, providing a complete view of all tax obligations.
 *
 * @example
 * ```typescript
 * const validity = new Validity(
 *   [departmentalInfo1, departmentalInfo2],
 *   [municipalInfo1, municipalInfo2]
 * );
 *
 * // Get total amount for all taxes
 * const totalAmount = validity.calculateTotalAmount();
 * ```
 */
export class Validity {
  /**
   * Creates a new Validity instance
   *
   * @param departmentalInformation - Array of departmental tax information
   * @param municipalInformation - Array of municipal tax information
   */
  constructor(
    public departmentalInformation: DepartmentalInformation[],
    public municipalInformation: MunicipalInformation[]
  ) {}

  /**
   * Calculates the total amount for all taxes (departmental + municipal)
   *
   * @returns The total amount for all taxes
   * @example
   * ```typescript
   * const total = validity.calculateTotalAmount(); // 3375000
   * ```
   */
  calculateTotalAmount(): number {
    const departmentalTotal = this.departmentalInformation.reduce(
      (sum, info) => sum + info.calculateTotal(),
      0
    );

    const municipalTotal = this.municipalInformation.reduce(
      (sum, info) => sum + info.calculateTotal(),
      0
    );

    return departmentalTotal + municipalTotal;
  }

  /**
   * Gets all overdue taxes
   *
   * @returns Array of overdue departmental taxes
   * @example
   * ```typescript
   * const overdueTaxes = validity.getOverdueTaxes();
   * ```
   */
  getOverdueTaxes(): DepartmentalInformation[] {
    return this.departmentalInformation.filter((info) => info.isOverdue());
  }

  /**
   * Gets the total number of tax records
   *
   * @returns Total count of tax records
   * @example
   * ```typescript
   * const count = validity.getTotalRecords(); // 4
   * ```
   */
  getTotalRecords(): number {
    return (
      this.departmentalInformation.length + this.municipalInformation.length
    );
  }

  /**
   * Checks if there are any overdue taxes
   *
   * @returns True if there are overdue taxes, false otherwise
   * @example
   * ```typescript
   * const hasOverdue = validity.hasOverdueTaxes(); // true/false
   * ```
   */
  hasOverdueTaxes(): boolean {
    return this.getOverdueTaxes().length > 0;
  }

  /**
   * Gets all taxes for a specific year
   *
   * @param year - The year to filter by
   * @returns Object containing departmental and municipal taxes for the year
   * @example
   * ```typescript
   * const taxes2024 = validity.getTaxesByYear(2024);
   * ```
   */
  getTaxesByYear(year: number): {
    departmental: DepartmentalInformation[];
    municipal: MunicipalInformation[];
  } {
    const departmental = this.departmentalInformation.filter(
      (info) => info.validity === year
    );

    const municipal = this.municipalInformation.filter(
      (info) => info.validity === year
    );

    return { departmental, municipal };
  }

  /**
   * Converts this instance to a plain DTO object for Redux state storage
   *
   * @returns Plain object representation with arrays of DTOs
   * @example
   * ```typescript
   * const dto = validity.toDTO();
   * dispatch(setValidities(dto));
   * ```
   */
  toDTO(): ValidityDTO {
    return {
      departmentalInformation: this.departmentalInformation.map((info) =>
        info.toDTO()
      ),
      municipalInformation: this.municipalInformation.map((info) =>
        info.toDTO()
      ),
    };
  }

  /**
   * Creates a Validity instance from a DTO
   *
   * @param dto - Plain object DTO from Redux state
   * @returns New Validity instance with entity methods
   * @example
   * ```typescript
   * const entity = Validity.fromDTO(dto);
   * const total = entity.calculateTotalAmount();
   * ```
   */
  static fromDTO(dto: ValidityDTO): Validity {
    return new Validity(
      dto.departmentalInformation.map((d) => DepartmentalInformation.fromDTO(d)),
      dto.municipalInformation.map((m) => MunicipalInformation.fromDTO(m))
    );
  }
}

/**
 * DTO (Data Transfer Object) for Validity
 *
 * Plain object representation of Validity for Redux state.
 * Contains arrays of DTOs instead of class instances.
 *
 * @see Validity - The entity class this DTO represents
 */
export interface ValidityDTO {
  departmentalInformation: DepartmentalInformationDTO[];
  municipalInformation: MunicipalInformationDTO[];
}
