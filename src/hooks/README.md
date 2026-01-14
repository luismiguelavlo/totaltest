# 🎣 Custom Hooks - Presentation Layer

## 📋 Overview

The Hooks module implements the **Presentation Layer** of Clean Architecture for the TotalApp vehicle tax payment system. These custom React hooks provide a clean interface between React components and the core business logic, handling state management, API coordination, and user interactions.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                       │
│                      (Custom Hooks)                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   useSearch     │  │  useGetToken    │  │ useCheckout  │ │
│  │                 │  │                 │  │              │ │
│  │ • fetchValidities│  │ • getToken      │  │ • generate   │ │
│  │ • Validity search│  │ • isLoading     │  │   Checkout   │ │
│  │ • API coord.    │  │ • Auth. state   │  │ • Payment    │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      CORE LAYER                            │
│                    (Use Cases)                             │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Structure

```
src/hooks/
├── README.md                    # This documentation
├── useSearch.tsx                # Vehicle validity search hook
├── useGetToken.tsx              # Authentication hook
└── useCheckout.tsx              # Payment checkout hook
```

## 🔄 Data Flow

### 1. Authentication Flow
```
Component → useGetToken → Core Use Case → API → Token
```

### 2. Search Flow
```
Component → useSearch → Core Use Case → API → Validity Data
```

### 3. Payment Flow
```
Component → useCheckout → Core Use Case → API → Checkout URL
```

## 🎯 Custom Hooks

### 1. useSearch Hook

**Purpose**: Provides functionality for searching vehicle tax validity information.

**Key Features**:
- Clean API for validity search
- Integration with core business logic
- Type-safe return values
- Error propagation from use cases

**API**:
```typescript
const { fetchValidities } = useSearch();

// Function signature
const validity = await fetchValidities(
  plateOrDni: string,
  token: string,
  idClient: string,
  idParametro: number
);
```

**Example Usage**:
```typescript
const SearchComponent = () => {
  const { fetchValidities } = useSearch();
  const [validity, setValidity] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (plate: string) => {
    try {
      setLoading(true);
      const result = await fetchValidities(
        plate,
        "bearer-token",
        "client123",
        1
      );
      setValidity(result);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={() => handleSearch("ABC123")}>
        Search Validity
      </button>
      {validity && (
        <div>
          <p>Total Amount: ${validity.calculateTotalAmount()}</p>
          <p>Overdue Taxes: {validity.getOverdueTaxes().length}</p>
        </div>
      )}
    </div>
  );
};
```

### 2. useGetToken Hook

**Purpose**: Handles user authentication and token generation.

**Key Features**:
- Credential validation
- Loading state management
- Security considerations
- Error handling

**API**:
```typescript
const { getToken, isLoading } = useGetToken();

// Function signature
const token = await getToken({
  username: string,
  password: string
});
```

**Example Usage**:
```typescript
const LoginForm = () => {
  const { getToken, isLoading } = useGetToken();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const token = await getToken({ username, password });
      localStorage.setItem("authToken", token);
      router.push("/dashboard");
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
        disabled={isLoading}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        disabled={isLoading}
      />
      <button type="submit" disabled={isLoading}>
        {isLoading ? "Authenticating..." : "Login"}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
};
```

### 3. useCheckout Hook

**Purpose**: Generates payment checkout sessions for tax payments.

**Key Features**:
- Loading state management
- Payment data handling
- Checkout URL generation
- Error handling

**API**:
```typescript
const { generateCheckout, isLoading } = useCheckout();

// Function signature
const checkoutUrl = await generateCheckout(paymentDataSCI: PaymentDataSCI);
```

**Example Usage**:
```typescript
const PaymentComponent = () => {
  const { generateCheckout, isLoading } = useCheckout();
  const [error, setError] = useState("");

  const handlePayment = async (paymentData: PaymentDataSCI) => {
    try {
      setError("");
      const url = await generateCheckout(paymentData);
      window.location.href = url;
    } catch (error) {
      setError("Failed to generate checkout. Please try again.");
    }
  };

  return (
    <div>
      <button 
        onClick={() => handlePayment(paymentData)}
        disabled={isLoading}
      >
        {isLoading ? "Generating Checkout..." : "Pay Now"}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
};
```

## 🔄 Integration Patterns

### Hook Composition
```typescript
const CombinedComponent = () => {
  const { getToken, isLoading: authLoading } = useGetToken();
  const { fetchValidities } = useSearch();
  const { generateCheckout, isLoading: paymentLoading } = useCheckout();

  const handleCompleteFlow = async (credentials: GetTokenProps, plate: string) => {
    try {
      // 1. Authenticate
      const token = await getToken(credentials);
      
      // 2. Search validity
      const validity = await fetchValidities(plate, token, "client123", 1);
      
      // 3. Generate payment
      const paymentData = createPaymentDataFromValidity(validity);
      const checkoutUrl = await generateCheckout(paymentData);
      
      // 4. Redirect to payment
      window.location.href = checkoutUrl;
    } catch (error) {
      console.error("Flow failed:", error);
    }
  };

  return (
    <button 
      onClick={() => handleCompleteFlow(credentials, "ABC123")}
      disabled={authLoading || paymentLoading}
    >
      Complete Payment Flow
    </button>
  );
};
```

### State Management Integration
```typescript
const HookWithRedux = () => {
  const dispatch = useDispatch();
  const { fetchValidities } = useSearch();
  const { validity } = useSelector((state: RootState) => state.validity);

  const handleSearch = async (plate: string) => {
    try {
      dispatch(setLoading(true));
      const result = await fetchValidities(plate, token, "client123", 1);
      dispatch(setValidity(result));
    } catch (error) {
      dispatch(setError(error.message));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <div>
      {/* Component JSX */}
    </div>
  );
};
```

## 🛡️ Error Handling

### Hook-Level Error Handling
```typescript
const HookWithErrorHandling = () => {
  const { getToken } = useGetToken();
  const [errorType, setErrorType] = useState<"auth" | "network" | null>(null);

  const handleLogin = async (credentials: GetTokenProps) => {
    try {
      setErrorType(null);
      const token = await getToken(credentials);
      // Handle success
    } catch (error) {
      if (error.message.includes("Credenciales")) {
        setErrorType("auth");
      } else {
        setErrorType("network");
      }
    }
  };

  return (
    <div>
      {/* Form JSX */}
      {errorType === "auth" && (
        <p className="error">Invalid credentials. Please try again.</p>
      )}
      {errorType === "network" && (
        <p className="error">Network error. Please check your connection.</p>
      )}
    </div>
  );
};
```

### Component-Level Error Boundaries
```typescript
const ErrorBoundary = ({ children }: { children: React.ReactNode }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="error-boundary">
        <h2>Something went wrong</h2>
        <button onClick={() => setHasError(false)}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <ErrorBoundaryWrapper onError={() => setHasError(true)}>
      {children}
    </ErrorBoundaryWrapper>
  );
};
```

## 🚀 Performance Considerations

### Loading State Management
```typescript
const OptimizedComponent = () => {
  const { getToken, isLoading: authLoading } = useGetToken();
  const { fetchValidities } = useSearch();
  const { generateCheckout, isLoading: paymentLoading } = useCheckout();

  const isLoading = authLoading || paymentLoading;

  return (
    <div>
      <button disabled={isLoading}>
        {isLoading ? "Processing..." : "Submit"}
      </button>
      {isLoading && <LoadingSpinner />}
    </div>
  );
};
```

### Memoization
```typescript
const MemoizedComponent = () => {
  const { fetchValidities } = useSearch();
  
  const handleSearch = useCallback(async (plate: string) => {
    const result = await fetchValidities(plate, token, "client123", 1);
    // Handle result
  }, [fetchValidities]);

  const debouncedSearch = useMemo(
    () => debounce(handleSearch, 300),
    [handleSearch]
  );

  return (
    <input
      onChange={(e) => debouncedSearch(e.target.value)}
      placeholder="Enter plate number"
    />
  );
};
```

## 🔒 Security Considerations

### Input Validation
```typescript
const SecureComponent = () => {
  const { getToken } = useGetToken();

  const handleLogin = async (username: string, password: string) => {
    // Additional validation at component level
    if (!username || !password) {
      throw new Error("Username and password are required");
    }

    if (username.length > 100 || password.length > 100) {
      throw new Error("Input too long");
    }

    try {
      const token = await getToken({ username, password });
      // Handle success
    } catch (error) {
      // Handle error
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
};
```

### Token Management
```typescript
const TokenManager = () => {
  const { getToken } = useGetToken();

  const handleLogin = async (credentials: GetTokenProps) => {
    try {
      const token = await getToken(credentials);
      
      // Secure token storage
      sessionStorage.setItem("authToken", token);
      
      // Set token expiration
      const expiration = new Date();
      expiration.setHours(expiration.getHours() + 1);
      sessionStorage.setItem("tokenExpiration", expiration.toISOString());
      
    } catch (error) {
      // Handle error
    }
  };

  return (
    <div>
      {/* Component JSX */}
    </div>
  );
};
```

## 🧪 Testing Strategy

### Unit Testing Hooks
```typescript
import { renderHook, act } from '@testing-library/react';
import { useGetToken } from './useGetToken';

describe('useGetToken', () => {
  it('should handle successful authentication', async () => {
    const { result } = renderHook(() => useGetToken());

    await act(async () => {
      const token = await result.current.getToken({
        username: 'test@example.com',
        password: 'password123'
      });
      
      expect(token).toBe('mock-token');
    });

    expect(result.current.isLoading).toBe(false);
  });

  it('should handle validation errors', async () => {
    const { result } = renderHook(() => useGetToken());

    await act(async () => {
      try {
        await result.current.getToken({
          username: '',
          password: 'password123'
        });
      } catch (error) {
        expect(error.message).toBe('Credenciales requeridas');
      }
    });
  });
});
```

### Integration Testing
```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LoginForm } from './LoginForm';

describe('LoginForm Integration', () => {
  it('should handle complete login flow', async () => {
    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText('Username'), {
      target: { value: 'test@example.com' }
    });

    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'password123' }
    });

    fireEvent.click(screen.getByText('Login'));

    await waitFor(() => {
      expect(screen.getByText('Authenticating...')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.queryByText('Authenticating...')).not.toBeInTheDocument();
    });
  });
});
```

## 📚 API Reference

### useSearch
- **`fetchValidities(plateOrDni, token, idClient, idParametro)`**: Searches for vehicle validity data
- **Returns**: Promise<Validity> - Validity entity with tax information

### useGetToken
- **`getToken(credentials)`**: Authenticates user and returns token
- **`isLoading`**: Boolean indicating authentication state
- **Returns**: Promise<string> - Authentication token

### useCheckout
- **`generateCheckout(paymentData)`**: Generates payment checkout session
- **`isLoading`**: Boolean indicating checkout generation state
- **Returns**: Promise<string> - Checkout URL

## 🔄 Migration Guide

### From Previous Version:
1. **Enhanced Error Handling**: Improved error propagation and handling
2. **Loading States**: Added loading state management to all hooks
3. **Type Safety**: Enhanced TypeScript interfaces and type checking
4. **Documentation**: Comprehensive TSDoc documentation

### Breaking Changes:
- None in current version
- All changes are backward compatible

## 🤝 Contributing

### Development Guidelines:
1. **Follow React Best Practices**: Use hooks correctly and efficiently
2. **Add Documentation**: Use TSDoc for all public APIs
3. **Write Tests**: Ensure hooks are thoroughly tested
4. **Error Handling**: Implement proper error handling
5. **Type Safety**: Maintain strict TypeScript usage

### Code Review Checklist:
- [ ] Hook follows React best practices
- [ ] Error handling is implemented
- [ ] Loading states are managed
- [ ] Documentation is up to date
- [ ] Tests are written and passing
- [ ] Type safety is maintained
- [ ] Performance is considered

---

**Developed with ❤️ following React best practices and Clean Architecture principles.**
