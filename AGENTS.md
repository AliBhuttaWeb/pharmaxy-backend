# Pharmaxy Backend — Engineering Guidelines

> Multi-tenant Pharmacy POS & Inventory SaaS — NestJS · Prisma · PostgreSQL · pnpm · Node 25

---

## Quick Reference

```
Controller → Service → Repository (extends BaseRepository) → Prisma
```

| Layer | Does | Never does |
|-------|------|------------|
| Controller | HTTP, call one service method | Business logic, DB access |
| Service | Business logic, throw exceptions, `buildPaginatedResponse` | `this.prisma.*`, other module's repositories |
| Repository | Extends `BaseRepository`, custom Prisma queries | Business logic, throw exceptions, duplicate CRUD/pagination boilerplate |

**Base Repository:** every standard model repository MUST extend `BaseRepository` (`@/common/repositories`) for `findById`, `findByIdIncludingDeleted`, `findFirst`, `paginate`, `create`, `update`, `delete` (soft/hard), `restore`, `count`, and `exists`.  
**Query Helpers:** use `buildSearchFilter`, `buildSoftDeleteFilter`, `buildOrderBy`, `buildDateRangeFilter`, and `buildExcludeIdFilter` from `@/common/repositories` instead of hand-writing repeated Prisma filter/sort boilerplate.  
**Paginated Lists:** services MUST wrap repository list results with `buildPaginatedResponse(result, query)` from `@/common/pagination`.  
**Cross-module:** service calls another module's **service**, never its repository.  
**Exports:** export **services**; repositories only when a sibling repository genuinely needs direct DB access.  
**Strings:** no inline strings anywhere — every module owns a `constants/messages.constants.ts`.  
**Permissions:** every non-public route requires `@Permissions(...)`.

---

## Deep Dives

| Topic | File |
|-------|------|
| Module structure & file naming | [docs/module.md](./docs/module.md) |
| DTOs | [docs/dtos.md](./docs/dtos.md) |
| Repository patterns (`BaseRepository` & query helpers) | [docs/repository.md](./docs/repository.md) |
| Service patterns | [docs/service.md](./docs/service.md) |
| Controller patterns | [docs/controller.md](./docs/controller.md) |
| Permissions | [docs/permissions.md](./docs/permissions.md) |
| Prisma schema conventions | [docs/schema.md](./docs/schema.md) |
| Adding a new module (checklist) | [docs/new-module.md](./docs/new-module.md) |

---

## Tech Stack

| | |
|-|-|
| Framework | NestJS |
| ORM | Prisma (output → `generated/prisma`) |
| Database | PostgreSQL |
| Auth | JWT + Passport |
| Package manager | pnpm |
| Node | 25 (`nvm use 25`) |
| Build | `pnpm run build` |
