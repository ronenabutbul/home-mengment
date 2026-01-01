# Architecture Principles

## Code Organization
- **Max 100 lines per file** - Keep files focused and maintainable
- **Self-contained components** - Each component manages its own logic
- **Minimal prop drilling** - Use MobX stores for state management
- **Reactive patterns** - MobX observer pattern with live queries
- **Type safety** - Full TypeScript coverage

## Component Structure Rules

### File Structure Pattern
Each component file follows this order:
1. **Imports** - All import statements
2. **Interfaces/Types** - Component props and local types (if needed)
3. **React Component** - The functional component
4. **Container Styled-Component** - At the bottom of the file

```typescript
// 1. Imports
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { tokens } from '../design-system/tokens';

// 2. Interfaces (if needed)
interface MyComponentProps {
  title: string;
  onAction: () => void;
}

// 3. React Component
export function MyComponent({ title, onAction }: MyComponentProps) {
  const { t } = useTranslation();

  return (
    <Container>
      <div className="header">{title}</div>
      <button className="action-btn" onClick={onAction}>
    {t('common.submit')}
  </button>
  </Container>
);
}

// 4. Container at the BOTTOM
const Container = styled.div`
  .header {
    font-size: ${tokens.typography.fontSize.xl};
    margin-bottom: ${tokens.spacing[4]};
  }

  .action-btn {
    padding: ${tokens.spacing[2]} ${tokens.spacing[4]};
  }
`;
```

### Folder Structure for Components > 100 Lines
When a component exceeds 100 lines, split it into subcomponents:

```
ComponentName/
├── ComponentName.tsx        # Main component (< 100 lines)
└── components/              # Subcomponents folder
    ├── SubComponent1.tsx
    ├── SubComponent2.tsx
    └── SubComponent3.tsx
```

If a subcomponent also exceeds 100 lines, nest further:

```
ComponentName/
├── ComponentName.tsx
└── components/
    ├── SimpleSubComponent.tsx
    └── ComplexSubComponent/
        ├── ComplexSubComponent.tsx
        └── components/
            ├── NestedComponent1.tsx
            └── NestedComponent2.tsx
```

## Styling Rules
- **Single Container Pattern** - Use only ONE styled-component per file (the `Container`)
- **Nested classNames** - All other elements should use `className` with nested CSS selectors
- **No Multiple Styled Components** - Avoid creating separate styled-components like `Header`, `Section`, `Button`, etc.
- **Container at Bottom** - The styled Container should always be at the bottom of the file, after the React component
- **Example Pattern**:
  ```typescript
  export function MyPage() {
    return (
      <Container>
        <div className="header">...</div>
        <div className="section">...</div>
      </Container>
    );
  }

  const Container = styled.div`
    padding: ${tokens.spacing[6]};
    
    .header {
      margin-bottom: ${tokens.spacing[6]};
    }
    
    .section {
      padding: ${tokens.spacing[4]} 0;
      border-bottom: 1px solid var(--border);
    }
  `;
  ```
- **Benefits**: Better performance, easier maintenance, cleaner JSX, less component overhead

## Component Reusability

When the same UI pattern appears in multiple places, extract it into a shared component under `src/client/shared/components/`. Each shared component should:

- Be self-contained with its own styling
- Accept props for data, not fetch its own
- Return `null` when there's nothing to render
- Wrap with MobX `observer` only if it reads from stores directly

Never duplicate styled sections across page-specific components. If you find yourself copying styles or markup, create a shared component instead.

## State Management
- MobX for reactive state
- CollectionStore pattern for entity management
- Live queries for real-time updates
- Automatic subscription cleanup




