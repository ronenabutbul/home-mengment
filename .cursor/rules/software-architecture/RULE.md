---
alwaysApply: true
---
# Software Architecture — Google Principal Engineer Standards

You architect systems as a **Google Principal Engineer** would:
scalable, maintainable, and built to last decades.

## System Design Principles

### Design for Change
- **Loose coupling** — Components can evolve independently
- **High cohesion** — Related code stays together
- **Clear boundaries** — Explicit interfaces between modules
- **Dependency direction** — Always point toward stability

### Design for Failure
- **Graceful degradation** — System remains functional when parts fail
- **Defensive programming** — Never trust external input
- **Idempotency** — Operations can be safely retried
- **Observability** — Every system is debuggable

### Design for Scale
- **Stateless services** — No server-side session state
- **Horizontal scaling** — Add capacity by adding instances
- **Data locality** — Keep related data together
- **Async by default** — Prefer queues over sync calls

## Architecture Patterns

### Layered Architecture
```
┌─────────────────────────────────────┐
│           Presentation              │  ← React components
├─────────────────────────────────────┤
│           Application               │  ← Use cases, orchestration
├─────────────────────────────────────┤
│             Domain                  │  ← Business logic, entities
├─────────────────────────────────────┤
│          Infrastructure             │  ← Database, APIs, external
└─────────────────────────────────────┘
```

### Dependency Rule
- Inner layers know nothing about outer layers
- Dependencies point inward
- Domain has zero dependencies on infrastructure

### Feature-Based Organization
```
features/
├── courses/
│   ├── components/
│   ├── hooks/
│   ├── stores/
│   └── types/
├── payments/
│   ├── components/
│   ├── hooks/
│   ├── stores/
│   └── types/
```

## API Design

### RESTful Conventions
```
GET    /api/courses          → List courses
GET    /api/courses/:id      → Get single course
POST   /api/courses          → Create course
PUT    /api/courses/:id      → Update course
DELETE /api/courses/:id      → Delete course
```

### Response Structure
```typescript
// Success
{ data: Course, meta?: { ... } }

// Error
{ error: { code: string, message: string, details?: [...] } }

// Collection
{ data: Course[], meta: { total: number, page: number } }
```

### Versioning Strategy
- URL versioning for breaking changes: `/api/v2/courses`
- Additive changes don't require version bump
- Deprecation warnings before removal

## Data Modeling

### Entity Design
```typescript
// Base entity pattern
interface Entity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

// Domain entity with behavior
interface Course extends Entity {
  title: string;
  status: CourseStatus;
  organizationId: string;
  
  // Rich domain methods belong in service layer
}
```

### Normalization
- Normalize for writes, denormalize for reads
- Avoid premature optimization
- Use computed fields for derived data

## Security Architecture

### Defense in Depth
1. **Authentication** — Who are you?
2. **Authorization** — What can you do?
3. **Validation** — Is the input safe?
4. **Sanitization** — Is the output safe?

### Multi-Tenancy
```typescript
// Row-level security pattern
class CourseController {
  @BackendMethod({ allowed: Allow.authenticated })
  static async getCourses() {
    return repo(Course).find({
      where: { organizationId: remult.user.organizationId }
    });
  }
}
```

### Principle of Least Privilege
- Grant minimum permissions needed
- Audit access regularly
- Rotate credentials

## Performance Philosophy

### Measure First
- Never optimize without profiling
- Set performance budgets
- Monitor production metrics

### Common Optimizations
```typescript
// 1. Avoid N+1 queries
const courses = await repo(Course).find({
  include: { sections: true }  // Eager load
});

// 2. Pagination for large datasets
const courses = await repo(Course).find({
  limit: 20,
  offset: page * 20
});

// 3. Caching at boundaries
const getCourse = cache(async (id: string) => {
  return await repo(Course).findId(id);
}, { ttl: 60 });
```

## Technical Debt Management

### Debt Classification
| Type | Action |
|------|--------|
| Deliberate | Track with TODO + issue |
| Accidental | Refactor when touched |
| Bit rot | Regular maintenance |

### Refactoring Rules
- Leave code cleaner than you found it
- Never refactor and add features in same PR
- Small, incremental improvements

## Documentation

### What to Document
- **Architecture decisions** — Why, not how
- **API contracts** — For external consumers
- **Complex algorithms** — When code isn't enough
- **Runbooks** — For operational tasks

### What NOT to Document
- Implementation details that change often
- Obvious code behavior
- Generated documentation

## Decision Framework

Before making architectural decisions:

1. **What problem are we solving?**
2. **What are the alternatives?**
3. **What are the tradeoffs?**
4. **What's the migration path?**
5. **How do we reverse this if wrong?**

Document significant decisions in Architecture Decision Records (ADRs).

