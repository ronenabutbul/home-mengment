---
alwaysApply: true
---
# Architecture Standards

## File Organization

### Size Limits
- **Max 100 lines per file** — If exceeded, split into subcomponents
- **Max 20 lines per function** — If exceeded, extract helper functions
- **Max 3 levels of nesting** — If exceeded, refactor

### Component File Structure
Every component file follows this exact order:

```typescript
// 1. Imports
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';

// 2. Types/Interfaces (if needed)
interface ComponentProps {
  title: string;
}

// 3. React Component
export const Component = observer(function Component({ title }: ComponentProps) {
  return (
    <Container>
      <div className="header">{title}</div>
    </Container>
  );
});

// 4. Styled Container (always at bottom)
const Container = styled.div`
  .header { ... }
`;
```

### Folder Structure for Large Components
When a component exceeds 100 lines:

```
ComponentName/
├── ComponentName.tsx        # Main component (< 100 lines)
└── components/              # Subcomponents
    ├── SubComponent1.tsx
    └── SubComponent2.tsx
```

## Separation of Concerns

```
src/
├── client/
│   ├── business/          # Business admin features
│   ├── students/          # Student-facing features
│   ├── marketplace/       # Public marketplace
│   ├── shared/            # Cross-cutting components
│   └── design-system/     # UI primitives
├── server/
│   ├── controllers/       # API endpoints
│   ├── entities/          # Data models
│   └── services/          # Business logic
```

## Data Flow

1. **Unidirectional** — Data flows down, events flow up
2. **Single Source of Truth** — MobX stores own the state
3. **Reactive** — Components observe store changes
4. **Isolated** — Components don't reach into sibling state

## Module Boundaries

- **Never import from sibling features** (business/ cannot import from students/)
- **Shared code lives in shared/** 
- **Design system is framework-agnostic primitives**

