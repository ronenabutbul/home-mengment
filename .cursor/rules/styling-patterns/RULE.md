---
alwaysApply: true
---
# Styling Patterns

## Single Container Pattern

### One Styled Component Per File
```typescript
// ✅ Correct: Single Container with nested selectors
export function UserCard({ user }: UserCardProps) {
  return (
    <Container>
      <div className="avatar">
        <img src={user.avatar} alt={user.name} />
      </div>
      <div className="info">
        <h3 className="name">{user.name}</h3>
        <span className="email">{user.email}</span>
      </div>
    </Container>
  );
}

const Container = styled.div`
  display: flex;
  gap: ${tokens.spacing[4]};
  padding: ${tokens.spacing[4]};

  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .info {
    display: flex;
    flex-direction: column;
  }

  .name {
    font-size: ${tokens.typography.fontSize.lg};
    font-weight: ${tokens.typography.fontWeight.semibold};
  }

  .email {
    color: var(--text-secondary);
    font-size: ${tokens.typography.fontSize.sm};
  }
`;
```

### What NOT to Do
```typescript
// ❌ Wrong: Multiple styled components
const Avatar = styled.div`...`;
const Info = styled.div`...`;
const Name = styled.h3`...`;
const Email = styled.span`...`;

// This creates unnecessary component overhead
// and makes the file harder to navigate
```

## Container Position

**Always place the Container at the BOTTOM of the file:**

```typescript
// 1. Imports
// 2. Types
// 3. Component
// 4. Container ← ALWAYS LAST
```

## Design Tokens

### Use Tokens, Not Magic Numbers
```typescript
// ✅ Correct
padding: ${tokens.spacing[4]};
font-size: ${tokens.typography.fontSize.lg};
border-radius: ${tokens.radii.md};

// ❌ Wrong
padding: 16px;
font-size: 18px;
border-radius: 8px;
```

### CSS Variables for Theme Values
```typescript
// ✅ Use CSS variables for colors
color: var(--text-primary);
background: var(--surface);
border-color: var(--border);

// ❌ Don't hardcode colors
color: #1a1a1a;
background: #ffffff;
```

## Responsive Design

### Mobile-First Breakpoints
```typescript
const Container = styled.div`
  // Mobile styles (default)
  padding: ${tokens.spacing[4]};
  
  // Tablet and up
  @media (min-width: 768px) {
    padding: ${tokens.spacing[6]};
  }
  
  // Desktop and up
  @media (min-width: 1024px) {
    padding: ${tokens.spacing[8]};
  }
`;
```

## Spacing System

Use the **8px grid system**:
- `tokens.spacing[1]` = 4px
- `tokens.spacing[2]` = 8px
- `tokens.spacing[3]` = 12px
- `tokens.spacing[4]` = 16px
- `tokens.spacing[6]` = 24px
- `tokens.spacing[8]` = 32px

## Layout Patterns

### Flexbox for 1D layouts
```typescript
.row {
  display: flex;
  align-items: center;
  gap: ${tokens.spacing[4]};
}
```

### Grid for 2D layouts
```typescript
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: ${tokens.spacing[6]};
}
```

