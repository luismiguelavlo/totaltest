# Módulo AI Chat - Documentación

## 📁 Estructura y Objetivo de Carpetas

### 🎯 **`src/app/(portal)/_components/ai-chat/`** - Componentes Reutilizables
**Objetivo**: Contiene componentes reutilizables del chat de IA que pueden ser usados en diferentes partes de la aplicación.

**Uso**: Estos componentes son compartidos y pueden ser importados desde cualquier parte del proyecto usando:
```typescript
import { MessageItem, ChatInput, Greeting, ThinkingMessage } from "@/app/(portal)/_components/ai-chat";
```

#### Subcarpetas:

1. **`message-item/`**
   - **Objetivo**: Componente para renderizar un mensaje individual del chat (usuario o asistente)
   - **Contenido**: 
     - `MessageItem.tsx` - Componente principal
     - `index.ts` - Exportaciones del módulo
   - **Uso**: Renderiza cada mensaje en la lista de conversación con animaciones y estilos diferenciados

2. **`chat-input/`**
   - **Objetivo**: Componente del área de input donde el usuario escribe mensajes
   - **Contenido**: 
     - `ChatInput.tsx` - Componente principal con auto-resize y validación
     - `index.ts` - Exportaciones del módulo
   - **Uso**: Input de texto con botón de envío, maneja Enter para enviar y Shift+Enter para nueva línea

3. **`greeting/`**
   - **Objetivo**: Componente de bienvenida que se muestra cuando el chat está vacío
   - **Contenido**: 
     - `Greeting.tsx` - Componente principal con animaciones
     - `index.ts` - Exportaciones del módulo
   - **Uso**: Mensaje inicial animado cuando no hay mensajes en el chat

4. **`thinking-message/`**
   - **Objetivo**: Componente que muestra un indicador visual cuando el asistente está "pensando"
   - **Contenido**: 
     - `ThinkingMessage.tsx` - Componente principal con animación
     - `index.ts` - Exportaciones del módulo
   - **Uso**: Se muestra mientras se procesa una respuesta del asistente

5. **`shared/`**
   - **Objetivo**: Recursos compartidos entre todos los componentes del chat
   - **Contenido**: 
     - `styles.module.scss` - Estilos SCSS compartidos (variables, clases comunes)
   - **Uso**: Variables de tema, estilos de mensajes, input, greeting, etc. Importado por todos los componentes

6. **`index.ts`**
   - **Objetivo**: Punto de entrada del módulo, exporta todos los componentes públicos
   - **Uso**: Centraliza las exportaciones para facilitar los imports desde otros módulos

---

### 🎯 **`src/app/(portal)/ai-chat/`** - Página Específica
**Objetivo**: Contiene la ruta y componentes específicos de la página `/ai-chat`.

**Uso**: Esta es la página Next.js que se renderiza cuando el usuario navega a `/ai-chat`.

#### Archivos y Carpetas:

1. **`page.tsx`**
   - **Objetivo**: Componente de página Next.js (App Router)
   - **Uso**: Renderiza el contenedor principal de la ruta `/ai-chat`
   - **Ruta**: `/ai-chat`

2. **`page.module.scss`**
   - **Objetivo**: Estilos específicos del contenedor de la página
   - **Uso**: Estilos del wrapper principal de la página

3. **`_components/AIChatPage/`**
   - **Objetivo**: Componente específico de esta página que orquesta todos los componentes reutilizables
   - **Contenido**: 
     - `AIChatPage.tsx` - Componente principal que maneja el estado del chat y orquesta los componentes
     - `AIChatPage.module.scss` - Estilos específicos del layout de la página
     - `index.ts` - Exportaciones del componente
   - **Uso**: 
     - Maneja el estado del chat (mensajes, input, typing)
     - Integra el Navbar
     - Orquesta los componentes reutilizables (MessageItem, ChatInput, Greeting, ThinkingMessage)
     - Simula respuestas del asistente (mock)

---

## 📊 Flujo de Uso

```
Usuario navega a /ai-chat
    ↓
page.tsx (Next.js route)
    ↓
AIChatPage.tsx (orquestador)
    ↓
┌─────────────────────────────────────┐
│ Componentes Reutilizables:          │
│ - Greeting (si no hay mensajes)     │
│ - MessageItem (para cada mensaje)   │
│ - ThinkingMessage (mientras procesa)│
│ - ChatInput (área de escritura)     │
│ - shared/styles.module.scss         │
└─────────────────────────────────────┘
```

## 🔄 Dependencias

### Componentes Reutilizables (`_components/ai-chat/`)
- ✅ **Independientes**: Cada componente puede usarse por separado
- ✅ **Comparten estilos**: Todos importan `shared/styles.module.scss`
- ✅ **Reutilizables**: Pueden usarse en otras páginas o modales

### Página Específica (`ai-chat/`)
- ✅ **Depende de**: Componentes reutilizables de `_components/ai-chat/`
- ✅ **Depende de**: Tipos globales (`@/types/ai-chat.types`)
- ✅ **Depende de**: Constantes globales (`@/app/lib/constants/ai-chat`)
- ✅ **Específica**: Solo para la ruta `/ai-chat`

## 📝 Principios de Arquitectura

1. **Separación de Responsabilidades**:
   - Componentes reutilizables en `_components/ai-chat/`
   - Componentes específicos de página en `ai-chat/_components/`

2. **Reutilización**:
   - Los componentes en `_components/ai-chat/` pueden usarse en cualquier parte
   - Los componentes en `ai-chat/_components/` son específicos de esa página

3. **Estilos Compartidos**:
   - Variables y estilos comunes en `shared/styles.module.scss`
   - Estilos específicos en cada componente individual

4. **Exports Centralizados**:
   - `index.ts` en cada carpeta facilita imports limpios
   - `index.ts` principal exporta todo el módulo

