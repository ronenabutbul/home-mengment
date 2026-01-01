---
alwaysApply: true
---
# TypeScript Standards

## Type Safety

### No Any — Ever
```typescript
// ❌ Forbidden
const data: any = fetchData();
function process(input: any): any { }

// ✅ Required
const data: UserResponse = fetchData();
function process(input: ProcessInput): ProcessOutput { }
```

### Explicit Over Inference (When It Adds Clarity)
```typescript
// ✅ Let TypeScript infer simple cases
const count = 0;
const name = 'John';
const items = [1, 2, 3];

// ✅ Be explicit for function signatures
function calculateTotal(items: CartItem[]): number { }

// ✅ Be explicit for complex objects
const config: ServerConfig = {
  port: 3000,
  host: 'localhost',
};
```

## Interface Design

### Props Interfaces
```typescript
// ✅ Clear, focused props
interface UserCardProps {
  user: User;
  onSelect?: (userId: string) => void;
}

// ❌ Avoid optional sprawl
interface UserCardProps {
  user?: User;
  userId?: string;
  userName?: string;
  onSelect?: () => void;
  onClick?: () => void;
  onHover?: () => void;
}
```

### Domain Models
```typescript
// ✅ Strong domain types
interface Course {
  id: string;
  title: string;
  status: CourseStatus;
  sections: Section[];
  createdAt: Date;
  organizationId: string;
}

type CourseStatus = 'draft' | 'published' | 'archived';

// ❌ Weak typing
interface Course {
  id: string;
  title: string;
  status: string;  // What values are valid?
  sections: any[]; // What's in here?
  createdAt: string; // Date as string?
}
```

## Utility Types

### Use Built-in Utilities
```typescript
// Partial - all properties optional
type CourseUpdate = Partial<Course>;

// Pick - select specific properties
type CoursePreview = Pick<Course, 'id' | 'title' | 'status'>;

// Omit - exclude specific properties
type CreateCourse = Omit<Course, 'id' | 'createdAt'>;

// Required - all properties required
type CompleteCourse = Required<Course>;
```

### Discriminated Unions for State
```typescript
// ✅ Type-safe state handling
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

function renderState<T>(state: AsyncState<T>) {
  switch (state.status) {
    case 'loading': return <Spinner />;
    case 'error': return <Error message={state.error.message} />;
    case 'success': return <Data data={state.data} />;
    default: return null;
  }
}
```

## Null Handling

### Prefer Undefined Over Null
```typescript
// ✅ Consistent with TypeScript conventions
interface UserProps {
  email?: string;           // optional = possibly undefined
  avatar: string | undefined; // explicitly can be undefined
}

// ❌ Avoid mixing null and undefined
interface UserProps {
  email: string | null;
  avatar?: string | null;
}
```

### Strict Null Checks
```typescript
// ✅ Handle nullability explicitly
const user = users.find(u => u.id === id);
if (!user) {
  throw new Error(`User ${id} not found`);
}
// user is now guaranteed to be User, not undefined
```

## Generics

### Use When Truly Generic
```typescript
// ✅ Good: Actually reusable
function first<T>(items: T[]): T | undefined {
  return items[0];
}

// ❌ Bad: Overly generic for no reason
function getUser<T extends User>(id: string): T {
  // Why generic if always returning User?
}
```

## Import Organization
```typescript
// 1. React
import { useState, useEffect } from 'react';

// 2. Third-party
import { observer } from 'mobx-react-lite';
import styled from 'styled-components';

// 3. Internal - absolute paths
import { useStores } from '@/hooks/useStores';
import { Button } from '@/design-system';

// 4. Relative imports
import { SubComponent } from './components/SubComponent';

// 5. Types (if separate)
import type { UserProps } from './types';
```

