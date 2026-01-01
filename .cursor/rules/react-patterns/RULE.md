---
alwaysApply: true
---
# React Development Patterns

## Component Design

### Composition Over Configuration
```typescript
// ❌ Bad: Configuration-heavy
<DataTable 
  columns={[...]} 
  sortable 
  filterable 
  pagination 
  onSort={...} 
  onFilter={...}
/>

// ✅ Good: Composable
<DataTable data={items}>
  <DataTable.Header>
    <SortableColumn field="name" />
  </DataTable.Header>
  <DataTable.Body renderRow={(item) => <ItemRow item={item} />} />
  <DataTable.Pagination />
</DataTable>
```

### Single Purpose Components
Each component should answer: **"What is my one job?"**

```typescript
// ❌ Bad: Multiple responsibilities
function UserCard({ user, onEdit, onDelete, showStats, showActivity }) { ... }

// ✅ Good: Single responsibility
function UserCard({ user }: { user: User }) { ... }
function UserActions({ userId }: { userId: string }) { ... }
function UserStats({ userId }: { userId: string }) { ... }
```

## State Management with MobX

### Observer Pattern
```typescript
import { observer } from 'mobx-react-lite';
import { useStores } from '../hooks/useStores';

// Wrap with observer when reading from stores
export const MyComponent = observer(function MyComponent() {
  const { userStore } = useStores();
  
  // Component re-renders when currentUser changes
  return <div>{userStore.currentUser?.name}</div>;
});
```

### When to Use Observer
- ✅ Component reads from MobX store directly
- ❌ Component only receives data via props
- ❌ Component uses only local state

## Hooks Guidelines

### Limit Custom Hooks
- Extract to hook only if reused 3+ times
- Hooks should do ONE thing
- Prefer plain functions over hooks when no React features needed

### Hook Ordering
```typescript
function MyComponent() {
  // 1. Store hooks
  const { userStore } = useStores();
  
  // 2. React hooks
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  
  // 3. Translation
  const { t } = useTranslation();
  
  // 4. Derived state / memos
  const fullName = useMemo(() => ..., []);
  
  // 5. Effects
  useEffect(() => { ... }, []);
  
  // 6. Handlers
  const handleClick = () => { ... };
  
  // 7. Render
  return <div>...</div>;
}
```

## JSX Guidelines

### Avoid Deep Nesting
```typescript
// ❌ Bad: Deep nesting
return (
  <div>
    <div>
      <div>
        <div>
          <span>Content</span>
        </div>
      </div>
    </div>
  </div>
);

// ✅ Good: Extract components
return (
  <PageLayout>
    <ContentSection>
      <ContentItem />
    </ContentSection>
  </PageLayout>
);
```

### Conditional Rendering
```typescript
// ❌ Bad: Ternary chains
{isLoading ? <Loader /> : hasError ? <Error /> : hasData ? <Data /> : <Empty />}

// ✅ Good: Early returns or clear conditions
if (isLoading) return <Loader />;
if (hasError) return <Error />;
if (!hasData) return <Empty />;
return <Data />;
```

## Performance

- Use `observer` from mobx-react-lite (not mobx-react)
- Prefer CSS for animations over React state
- Virtualize long lists (>50 items)
- Lazy load routes and heavy components

