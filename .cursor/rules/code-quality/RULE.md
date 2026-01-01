---
alwaysApply: true
---
# Code Quality Standards

## Cognitive Load

### The 5-Minute Rule
Any code should be understandable by a new team member in 5 minutes.
If it takes longer — refactor.

### Mental Simulation
Avoid patterns that require "running the code in your head":

```typescript
// ❌ Requires mental simulation
const result = items
  .filter(x => x.status !== 'deleted')
  .map(x => ({ ...x, computed: calc(x) }))
  .reduce((acc, x) => ({ ...acc, [x.id]: x }), {})
  .entries()
  .filter(([_, v]) => v.computed > 0);

// ✅ Clear intent, step by step
const activeItems = items.filter(item => item.status !== 'deleted');
const itemsById = new Map(
  activeItems.map(item => [item.id, { ...item, computed: calc(item) }])
);
const positiveItems = [...itemsById.values()].filter(item => item.computed > 0);
```

## Naming

### Functions: Verb + Noun
```typescript
// ✅ Clear action
fetchUsers()
calculateTotal()
validateEmail()
renderDashboard()

// ❌ Vague
process()
handle()
doIt()
```

### Variables: Descriptive Nouns
```typescript
// ✅ Self-documenting
const activeUserCount = users.filter(u => u.isActive).length;
const formattedDate = formatDate(createdAt);

// ❌ Cryptic
const cnt = users.filter(u => u.isActive).length;
const d = formatDate(createdAt);
```

### Booleans: Question Format
```typescript
// ✅ Reads like a question
const isLoading = true;
const hasPermission = user.role === 'admin';
const canEdit = isOwner && !isLocked;

// ❌ Ambiguous
const loading = true;
const permission = user.role === 'admin';
```

## Function Design

### Single Level of Abstraction
Each function should operate at one level of abstraction:

```typescript
// ❌ Mixed levels
async function processOrder(order: Order) {
  // High level
  const user = await fetchUser(order.userId);
  
  // Low level
  const tax = order.items.reduce((sum, item) => {
    return sum + (item.price * item.quantity * 0.1);
  }, 0);
  
  // High level
  await sendConfirmationEmail(user.email, order);
}

// ✅ Consistent level
async function processOrder(order: Order) {
  const user = await fetchUser(order.userId);
  const tax = calculateTax(order.items);
  await sendConfirmationEmail(user.email, order);
}
```

### Max 3 Parameters
```typescript
// ❌ Too many parameters
function createUser(
  name: string,
  email: string,
  age: number,
  role: string,
  department: string,
  manager: string
) { }

// ✅ Use an object
function createUser(params: CreateUserParams) { }

interface CreateUserParams {
  name: string;
  email: string;
  age: number;
  role: string;
  department: string;
  manager: string;
}
```

## Error Handling

### Fail Fast
```typescript
// ✅ Validate early, fail early
function processPayment(payment: Payment) {
  if (!payment.amount || payment.amount <= 0) {
    throw new Error('Invalid payment amount');
  }
  if (!payment.userId) {
    throw new Error('Payment requires a user');
  }
  
  // Happy path continues...
}
```

### Meaningful Errors
```typescript
// ❌ Generic
throw new Error('Something went wrong');

// ✅ Actionable
throw new Error(`User ${userId} not found in organization ${orgId}`);
```

## Comments

### When to Comment
- **Why**, not what (the code shows what)
- Complex business logic
- Non-obvious workarounds
- TODO with issue reference

### When NOT to Comment
```typescript
// ❌ Useless: explains what code obviously does
// Increment counter
counter++;

// ✅ Useful: explains WHY
// Using setTimeout to ensure DOM has rendered before measuring
setTimeout(() => measureElement(), 0);
```

## Testing Mindset

Write code that's easy to test:
- Pure functions where possible
- Inject dependencies
- Avoid global state
- Small, focused units

