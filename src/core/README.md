# 🎯 Core Module - Domain Layer

## 📋 Overview

The Core module implements the **Domain Layer** of Clean Architecture for the TotalApp vehicle tax payment system. This layer contains the core business logic, domain entities, and use cases that are independent of external concerns like databases, APIs, or UI frameworks.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CORE MODULE                          │
│                     (Domain Layer)                          │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   ENTITIES      │  │   USE CASES     │  │ ERROR HANDLE │ │
│  │                 │  │                 │  │              │ │
│  │ • Validity      │  │ • searchValidity│  │ • handleError│ │
│  │ • Departmental  │  │ • generateCheck │  │              │ │
│  │ • Municipal     │  │ • getToken      │  │              │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Structure

```
src/core/
├── README.md                    # This documentation
├── index.ts                     # Module exports
├── entities/                    # Domain entities
│   └── validity.entity.ts       # Tax validity entities
├── use-cases/                   # Business logic
│   ├── search-validity.use-cases.ts    # Search tax validity
│   ├── generate-checkout.use-cases.ts  # Generate payment checkout
│   └── get-token.use-cases.ts          # Authentication
└── handle-error/                # Error handling
    └── handlerError.ts          # Centralized error handler
```

## 🔄 Data Flow

### 1. Authentication Flow

```
User Credentials → getTokenUseCase → Authentication Service → Access Token
```

### 2. Validity Search Flow

```
Plate/DNI → searchValidity → API Service → ValidityMapper → Domain Entities
```

### 3. Payment Flow

```
Payment Data → generateCheckoutUseCases → Payment Service → Checkout URL
```

## 🎯 Domain Entities

### Validity

The main aggregate that represents complete tax validity information for a vehicle.

```typescript
const validity = new Validity([departmentalInfo1, departmentalInfo2], [municipalInfo1, municipalInfo2]);

// Business operations
const totalAmount = validity.calculateTotalAmount();
const overdueTaxes = validity.getOverdueTaxes();
const taxes2024 = validity.getTaxesByYear(2024);
```

### DepartmentalInformation

Represents departmental tax information with business logic for calculations.

```typescript
const deptInfo = new DepartmentalInformation(
  'ABC123', // plate
  2023, // declaration
  2024 // validity
  // ... other properties
);

// Business operations
const total = deptInfo.calculateTotal();
const isOverdue = deptInfo.isOverdue();
const daysOverdue = deptInfo.getDaysOverdue();
```

### MunicipalInformation

Represents municipal tax information with business logic for municipal taxes.

```typescript
const municipalInfo = new MunicipalInformation(
  2024, // validity
  12345, // liquidationNumber
  'FAC001' // invoiceCode
  // ... other properties
);

// Business operations
const total = municipalInfo.calculateTotal();
const isActive = municipalInfo.isActiveForCurrentYear();
```

## 🔧 Use Cases

### 1. Search Validity (`searchValidity`)

**Purpose**: Retrieves and processes vehicle tax validity information.

**Input**:

- `plateOrDni`: Vehicle plate or DNI number
- `fetcher`: HTTP adapter for API communication
- `token`: Authentication token
- `idClient`: Client identifier
- `idParametro`: Parameter identifier

**Output**: `Validity` entity with complete tax information

**Example**:

```typescript
const validity = await searchValidity({
  plateOrDni: 'ABC123',
  fetcher: httpAdapter,
  token: 'bearer-token',
  idClient: 'client123',
  idParametro: 1,
});
```

### 2. Generate Checkout (`generateCheckoutUseCases`)

**Purpose**: Creates payment checkout sessions for tax payments.

**Input**:

- `fetcher`: HTTP adapter for payment service
- `paymentDataSCI`: Complete payment information

**Output**: Checkout URL for payment completion

**Example**:

```typescript
const checkoutUrl = await generateCheckoutUseCases(httpAdapter, {
  idParametro: 1,
  idCliente: 123,
  referencia: 'REF123',
  descripcionPago: 'Pago de impuestos vehiculares',
  nombrePagador: 'Juan Pérez',
  // ... other payment data
});

// Redirect user to payment
window.location.href = checkoutUrl;
```

### 3. Get Token (`getTokenUseCase`)

**Purpose**: Authenticates users and obtains access tokens.

**Input**:

- `fetcher`: HTTP adapter for authentication service
- `credentials`: Username and password

**Output**: Authentication token

**Example**:

```typescript
const token = await getTokenUseCase(httpAdapter, {
  Username: 'user@example.com',
  Password: 'securePassword123',
});

// Use token for API calls
const headers = { Authorization: `Bearer ${token}` };
```

## 🛡️ Error Handling

The core module uses a centralized error handling system through the `handleError` function.

### Error Types Handled:

- **400**: Bad Request - Invalid input
- **401**: Unauthorized - Authentication required
- **403**: Forbidden - Insufficient permissions
- **404**: Not Found - Resource not found
- **500**: Internal Server Error - Server-side error
- **0**: Unknown Error - Default for unhandled errors

### Usage:

```typescript
try {
  const result = await someUseCase();
  return result;
} catch (error) {
  const processedError = handleError(error);
  throw new Error(`${processedError.message} ${processedError.status}`);
}
```

## 🔄 Integration with Other Layers

### Presentation Layer (Hooks)

```typescript
// hooks/useSearch.tsx
import { searchValidity } from '@/core';

export const useSearch = () => {
  const fetchValidities = async (plateOrDni: string, token: string) => {
    return await searchValidity({
      plateOrDni,
      fetcher: totalSciApiFetcher,
      token,
      idClient: 'client123',
      idParametro: 1,
    });
  };

  return { fetchValidities };
};
```

### Infrastructure Layer (Mappers)

```typescript
// infraestructure/mappers/validity.mapper.ts
import { Validity } from '@/core/entities/validity.entity';

export const ValidityMapper = {
  fromResponseToEntity: (response: ValidityResponse): Validity => {
    // Transform API response to domain entities
    return new Validity(departmentalInfo, municipalInfo);
  },
};
```

## 🎯 Business Rules

### Tax Calculations

- **Departmental Tax**: Base tax + penalties + interest - discounts
- **Municipal Tax**: Transit tax + consortium fees
- **Total Amount**: Sum of all departmental and municipal taxes

### Validation Rules

- Vehicle plates must be valid format
- Tax years must be current or past
- Due dates must be valid dates
- Amounts must be positive numbers

### Authentication Rules

- Credentials must be provided
- Tokens have expiration times
- Failed authentication requires re-authentication

## 🚀 Performance Considerations

### Optimization Strategies:

1. **Single API Calls**: Each use case makes minimal API calls
2. **Efficient Mapping**: Data transformation happens once
3. **Error Caching**: Common errors are handled efficiently
4. **Memory Management**: Entities are lightweight and focused

### Best Practices:

- Use dependency injection for HTTP adapters
- Implement proper error boundaries
- Cache frequently accessed data
- Minimize object creation in loops

## 🔒 Security Considerations

### Data Protection:

- Sensitive data (passwords, tokens) not logged
- HTTPS required for all API communications
- Input validation at entity level
- Secure token handling

### Authentication:

- Token-based authentication
- Automatic token refresh handling
- Secure credential transmission
- Rate limiting support

## 🧪 Testing Strategy

### Unit Testing:

```typescript
describe('Validity Entity', () => {
  it('should calculate total amount correctly', () => {
    const validity = new Validity([deptInfo], [municipalInfo]);
    expect(validity.calculateTotalAmount()).toBe(3375000);
  });

  it('should identify overdue taxes', () => {
    const validity = new Validity([overdueDeptInfo], []);
    expect(validity.hasOverdueTaxes()).toBe(true);
  });
});
```

### Integration Testing:

```typescript
describe('Search Validity Use Case', () => {
  it('should return validity data for valid plate', async () => {
    const validity = await searchValidity({
      plateOrDni: 'ABC123',
      fetcher: mockHttpAdapter,
      token: 'valid-token',
      idClient: 'client123',
      idParametro: 1,
    });

    expect(validity).toBeInstanceOf(Validity);
    expect(validity.getTotalRecords()).toBeGreaterThan(0);
  });
});
```

## 📚 API Reference

### Entities

- [`Validity`](./entities/validity.entity.ts#L45) - Main aggregate for tax validity
- [`DepartmentalInformation`](./entities/validity.entity.ts#L1) - Departmental tax entity
- [`MunicipalInformation`](./entities/validity.entity.ts#L31) - Municipal tax entity

### Use Cases

- [`searchValidity`](./use-cases/search-validity.use-cases.ts#L35) - Search tax validity
- [`generateCheckoutUseCases`](./use-cases/generate-checkout.use-cases.ts#L25) - Generate payment checkout
- [`getTokenUseCase`](./use-cases/get-token.use-cases.ts#L35) - Authenticate user

### Error Handling

- [`handleError`](./handle-error/handlerError.ts#L45) - Centralized error processor

## 🔄 Migration Guide

### From Previous Version:

1. **Entity Changes**: New business methods added to entities
2. **Error Handling**: Centralized error handling implementation
3. **Type Safety**: Enhanced TypeScript interfaces
4. **Documentation**: Comprehensive TSDoc documentation

### Breaking Changes:

- None in current version
- All changes are backward compatible

### Development Guidelines:

1. **Follow Clean Architecture**: Keep domain logic independent
2. **Add Documentation**: Use TSDoc for all public APIs
3. **Write Tests**: Ensure business logic is thoroughly tested
4. **Error Handling**: Use centralized error handling
5. **Type Safety**: Maintain strict TypeScript usage

### Code Review Checklist:

- [ ] Business logic is correct and complete
- [ ] Error handling is implemented
- [ ] Documentation is up to date
- [ ] Tests are written and passing
- [ ] Type safety is maintained
- [ ] Performance is considered

---

**Developed with ❤️ following Clean Architecture principles and best practices.**
