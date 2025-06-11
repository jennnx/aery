# CLI.md - Aery Generator Commands for LLMs

## Overview

This document provides exact instructions for LLMs to generate Aery code structures. When a user types a command like `make:module auth`, follow these instructions precisely.

## Commands

### `make:module [name]`

Creates a new feature module with minimal structure.

**Files to create:**

1. `src/modules/[name]/[name].routes.ts`:

```typescript
import { aery } from '$/core/factory'

export const [name]Router = aery()

// Routes will be defined here
```

2. `src/modules/[name]/[name].service.ts`:

```typescript
import type { PrismaClient } from '$/generated/prisma/client'
import type { Logger } from 'pino'

export class [Name]Service {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  // Service methods will be defined here
}
```

3. `src/modules/[name]/[name].schemas.ts`:

**If a Prisma model exists** with matching name (e.g., `User` model for `user` module):

```typescript
import { z } from 'zod'
import {
  [Name]Schema,
  [Name]CreateInputSchema,
  [Name]UpdateInputSchema
} from '$/generated/prisma/zod'

// Custom request schemas (extend or customize as needed)
export const Create[Name]RequestSchema = [Name]CreateInputSchema.extend({
  // Add custom validations here
})

export const Update[Name]RequestSchema = [Name]UpdateInputSchema.extend({
  // Add custom validations here
})

// ============ Generated Types ============
// These are auto-generated from Prisma schema
export { [Name]Schema as [Name]ResponseSchema } from '$/generated/prisma/zod'

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

**Console output:** ✨ Auto-inferred schemas from Prisma model '[Name]'

**If no Prisma model exists**:

```typescript
import { z } from 'zod'

// Request schemas
export const Create[Name]RequestSchema = z.object({
  // Define fields here
})

export const Update[Name]RequestSchema = z.object({
  // Define fields here
})

// Response schemas
export const [Name]ResponseSchema = z.object({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
})

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

4. `src/modules/[name]/tests/[name].service.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Service } from '../[name].service'
import { createMockBindings } from '$/../test/helpers'
import type { AppBindings } from '$/core/types'

describe('[Name]Service', () => {
  let service: [Name]Service
  let bindings: AppBindings

  beforeEach(() => {
    bindings = createMockBindings()
    service = new [Name]Service(bindings.prisma, bindings.logger)
  })

  it('should create a [name]', async () => {
    // TODO: Implement test
    expect(true).toBe(true)
  })
})
```

**Also do:**

- Import and mount the router in `src/app.ts`:

  ```typescript
  import { [name]Router } from './modules/[name]/[name].routes'

  // In createApp function, add:
  app.route('/[name]', [name]Router)
  ```

**Naming conventions:**

- `[name]` = lowercase, kebab-case (e.g., `user-profile`)
- `[Name]` = PascalCase (e.g., `UserProfile`)

### `make:module [name] -r` (Resource flag)

Creates a full CRUD module with all the files from basic `make:module` PLUS:

**Additional files:**

1. **Update** `src/modules/[name]/[name].routes.ts` with CRUD routes:

```typescript
import { zValidator } from '@hono/zod-validator'
import { aery } from '$/core/factory'
import { [Name]Service } from './[name].service'
import { Create[Name]RequestSchema, Update[Name]RequestSchema } from './[name].schemas'
import { NotFoundError } from '$/core/errors'

export const [name]Router = aery()

// GET /[name] - List all
[name]Router.get('/', async (c) => {
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const items = await service.findAll()

  return c.json({ ok: true, data: items })
})

// GET /[name]/:id - Get one
[name]Router.get('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const item = await service.findById(id)

  if (!item) {
    throw new NotFoundError('[Name]')
  }

  return c.json({ ok: true, data: item })
})

// POST /[name] - Create
[name]Router.post('/',
  zValidator('json', Create[Name]RequestSchema),
  async (c) => {
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.create(data)

    return c.json({ ok: true, data: item }, 201)
  }
)

// PUT /[name]/:id - Update
[name]Router.put('/:id',
  zValidator('json', Update[Name]RequestSchema),
  async (c) => {
    const id = c.req.param('id')
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.update(id, data)

    if (!item) {
      throw new NotFoundError('[Name]')
    }

    return c.json({ ok: true, data: item })
  }
)

// DELETE /[name]/:id - Delete
[name]Router.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  await service.delete(id)

  return c.json({ ok: true })
})
```

2. **Create** `src/modules/[name]/[name].repository.ts`:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Repository {
  constructor(private prisma: PrismaClient) {}

  async findAll(): Promise<[Name]Response[]> {
    return this.prisma.[name].findMany()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    return this.prisma.[name].findUnique({
      where: { id }
    })
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    return this.prisma.[name].create({ data })
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    try {
      return await this.prisma.[name].update({
        where: { id },
        data
      })
    } catch (error) {
      return null
    }
  }

  async delete(id: string): Promise<void> {
    await this.prisma.[name].delete({
      where: { id }
    })
  }
}
```

3. **Update** `src/modules/[name]/[name].service.ts` with CRUD methods:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Logger } from 'pino'
import { [Name]Repository } from './[name].repository'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Service {
  private repository: [Name]Repository

  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {
    this.repository = new [Name]Repository(prisma)
  }

  async findAll(): Promise<[Name]Response[]> {
    this.logger.info('Fetching all [name]s')
    return this.repository.findAll()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    this.logger.info({ id }, 'Fetching [name] by id')
    return this.repository.findById(id)
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    this.logger.info({ data }, 'Creating [name]')
    const item = await this.repository.create(data)
    this.logger.info({ id: item.id }, '[Name] created')
    return item
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    this.logger.info({ id, data }, 'Updating [name]')
    return this.repository.update(id, data)
  }

  async delete(id: string): Promise<void> {
    this.logger.info({ id }, 'Deleting [name]')
    await this.repository.delete(id)
  }
}
```

4. **Create** `src/modules/[name]/tests/[name].repository.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Repository } from '../[name].repository'
import { prisma } from '$/core/prisma'
import { create[Name] } from '$/test/factories/[name].factory'

describe('[Name]Repository', () => {
  let repository: [Name]Repository

  beforeEach(() => {
    repository = new [Name]Repository(prisma)
  })

  it('should find all [name]s', async () => {
    // Arrange
    await create[Name]()
    await create[Name]()

    // Act
    const items = await repository.findAll()

    // Assert
    expect(items).toHaveLength(2)
  })

  it('should find [name] by id', async () => {
    // Arrange
    const item = await create[Name]()

    // Act
    const found = await repository.findById(item.id)

    // Assert
    expect(found?.id).toBe(item.id)
  })
})
```

---

### `make:model [name]`

Creates or updates a Prisma schema file.

**If** `prisma/models/[module].prisma` exists where module is inferred from context or explicitly provided:

- Add the model to the existing file

**Otherwise** create `prisma/models/[name].prisma`:

```prisma
// This file is part of the multi-file Prisma schema.
// Learn more: https://pris.ly/d/prisma-schema

model [Name] {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Add fields here
}
```

**After creating the model:**

1. **Check if a module exists** with matching name (e.g., `user` module for `User` model)
2. **If module exists**, ask the user:
   ```
   ⚡ A module named '[name]' exists. Would you like to update [name].schemas.ts with auto-generated Prisma Zod types? (y/n)
   ```
3. **If user confirms**, update the schemas file to use generated types (see schemas pattern above)

**Also update** `prisma/schema.prisma` to include the generator if not present:

```prisma
generator zod {
  provider                         = "zod-prisma-types"
  output                           = "../src/generated/prisma/zod"
  createRelationValuesTypes        = true
  createPartialTypes               = true
  createOptionalDefaultValuesTypes = true
  createInputTypes                 = true
}
```

**Naming conventions:**

- Model name = PascalCase singular (e.g., `UserProfile`)
- Table will be auto-pluralized by Prisma

---

### `make:model [name] -f` (Factory flag)

Creates the model as above AND creates a test factory.

**Create** `src/test/factories/[name].factory.ts`:

```typescript
import { faker } from '@faker-js/faker'
import { prisma } from '$/core/prisma'
import type { [Name] } from '$/generated/prisma/client'

export async function create[Name](overrides?: Partial<[Name]>): Promise<[Name]> {
  return prisma.[name].create({
    data: {
      // Add default fields with faker
      // Example: name: faker.person.fullName(),
      ...overrides
    }
  })
}

export function build[Name](overrides?: Partial<[Name]>): [Name] {
  return {
    id: faker.string.uuid(),
    createdAt: new Date(),
    updatedAt: new Date(),
    // Add default fields with faker
    ...overrides
  }
}
```

---

### `make:job [name]`

Creates a background job in the global jobs folder.

**Create** `src/jobs/[name].job.ts`:

```typescript
import type { Job } from 'bullmq'
import { z } from 'zod'

// Define job data schema
export const [Name]JobDataSchema = z.object({
  // Define job payload here
})

export type [Name]JobData = z.infer<typeof [Name]JobDataSchema>

export const [name]Job = {
  name: '[name]',

  async process(job: Job<[Name]JobData>) {
    const { data } = job

    // Job processing logic here

    return { success: true }
  },

  options: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    }
  }
}
```

**Also add** to `src/jobs/index.ts` (create if doesn't exist):

```typescript
export { [name]Job } from './[name].job'
```

---

### `make:job [name] -m [module]` (Module flag)

Creates the job inside a module's jobs folder.

**Create** `src/modules/[module]/jobs/[name].job.ts` with same content as above.

---

### `make:mail [name]`

Creates an email template in the global mails folder.

**Create** `src/core/mails/[name].mail.ts`:

```typescript
import { mail } from '$/core/mail'
import { z } from 'zod'

// Define email data schema
export const [Name]EmailDataSchema = z.object({
  to: z.string().email(),
  // Add other fields like: name, token, etc.
})

export type [Name]EmailData = z.infer<typeof [Name]EmailDataSchema>

export async function send[Name]Email(data: [Name]EmailData) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>[Email Title]</title>
      </head>
      <body>
        <h1>Hello!</h1>
        <p>This is the [name] email template.</p>
      </body>
    </html>
  `

  return mail.send({
    to: data.to,
    subject: '[Email Subject]',
    html
  })
}
```

---

### `make:mail [name] -m [module]` (Module flag)

Creates the email template inside a module.

**Create** `src/modules/[module]/[name].mail.ts` with same content as above, adjusting the import path for mail.

---

### `make:factory [model]`

Creates a test factory for an existing Prisma model.

**Create** `src/test/factories/[model].factory.ts` with the same content as shown in `make:model -f`.

**Note:** The model must already exist in Prisma schema.

---

## Additional Instructions

### Path Aliases

- \*\*Always use `# CLI.md - Aery Generator Commands for LLMs

## Overview

This document provides exact instructions for LLMs to generate Aery code structures. When a user types a command like `make:module auth`, follow these instructions precisely.

## Commands

### `make:module [name]`

Creates a new feature module with minimal structure.

**Files to create:**

1. `src/modules/[name]/[name].routes.ts`:

```typescript
import { aery } from '$/core/factory'

export const [name]Router = aery()

// Routes will be defined here
```

2. `src/modules/[name]/[name].service.ts`:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Logger } from 'pino'

export class [Name]Service {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  // Service methods will be defined here
}
```

3. `src/modules/[name]/[name].schemas.ts`:

**If a Prisma model exists** with matching name (e.g., `User` model for `user` module):

```typescript
import { z } from 'zod'
import {
  [Name]Schema,
  [Name]CreateInputSchema,
  [Name]UpdateInputSchema
} from '$/generated/prisma/zod'

// Custom request schemas (extend or customize as needed)
export const Create[Name]RequestSchema = [Name]CreateInputSchema.extend({
  // Add custom validations here
})

export const Update[Name]RequestSchema = [Name]UpdateInputSchema.extend({
  // Add custom validations here
})

// ============ Generated Types ============
// These are auto-generated from Prisma schema
export { [Name]Schema as [Name]ResponseSchema } from '$/generated/prisma/zod'

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

**Console output:** ✨ Auto-inferred schemas from Prisma model '[Name]'

**If no Prisma model exists**:

```typescript
import { z } from 'zod'

// Request schemas
export const Create[Name]RequestSchema = z.object({
  // Define fields here
})

export const Update[Name]RequestSchema = z.object({
  // Define fields here
})

// Response schemas
export const [Name]ResponseSchema = z.object({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
})

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

4. `src/modules/[name]/tests/[name].service.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Service } from '../[name].service'
import { createMockBindings } from '$/../test/helpers'
import type { AppBindings } from '$/core/types'

describe('[Name]Service', () => {
  let service: [Name]Service
  let bindings: AppBindings

  beforeEach(() => {
    bindings = createMockBindings()
    service = new [Name]Service(bindings.prisma, bindings.logger)
  })

  it('should create a [name]', async () => {
    // TODO: Implement test
    expect(true).toBe(true)
  })
})
```

**Also do:**

- Import and mount the router in `src/app.ts`:

  ```typescript
  import { [name]Router } from './modules/[name]/[name].routes'

  // In createApp function, add:
  app.route('/[name]', [name]Router)
  ```

**Naming conventions:**

- `[name]` = lowercase, kebab-case (e.g., `user-profile`)
- `[Name]` = PascalCase (e.g., `UserProfile`)

## Setup Instructions

### Initial Setup

1. Install `zod-prisma-types`:

   ```bash
   pnpm add -D zod-prisma-types
   ```

2. Add the generator to `prisma/schema.prisma`:

   ```prisma
   generator zod {
     provider                         = "zod-prisma-types"
     output                           = "../src/generated/prisma/zod"
     createRelationValuesTypes        = true
     createPartialTypes               = true
     createOptionalDefaultValuesTypes = true
     createInputTypes                 = true
   }
   ```

3. After any Prisma schema changes, run:
   ```bash
   pnpm prisma generate
   ```

---

### `make:module [name] -r` (Resource flag)

Creates a full CRUD module with all the files from basic `make:module` PLUS:

**Additional files:**

1. **Update** `src/modules/[name]/[name].routes.ts` with CRUD routes:

```typescript
import { zValidator } from '@hono/zod-validator'
import { aery } from '$/core/factory'
import { [Name]Service } from './[name].service'
import { Create[Name]RequestSchema, Update[Name]RequestSchema } from './[name].schemas'
import { NotFoundError } from '$/core/errors'

export const [name]Router = aery()

// GET /[name] - List all
[name]Router.get('/', async (c) => {
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const items = await service.findAll()

  return c.json({ ok: true, data: items })
})

// GET /[name]/:id - Get one
[name]Router.get('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const item = await service.findById(id)

  if (!item) {
    throw new NotFoundError('[Name]')
  }

  return c.json({ ok: true, data: item })
})

// POST /[name] - Create
[name]Router.post('/',
  zValidator('json', Create[Name]RequestSchema),
  async (c) => {
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.create(data)

    return c.json({ ok: true, data: item }, 201)
  }
)

// PUT /[name]/:id - Update
[name]Router.put('/:id',
  zValidator('json', Update[Name]RequestSchema),
  async (c) => {
    const id = c.req.param('id')
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.update(id, data)

    if (!item) {
      throw new NotFoundError('[Name]')
    }

    return c.json({ ok: true, data: item })
  }
)

// DELETE /[name]/:id - Delete
[name]Router.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  await service.delete(id)

  return c.json({ ok: true })
})
```

2. **Create** `src/modules/[name]/[name].repository.ts`:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Repository {
  constructor(private prisma: PrismaClient) {}

  async findAll(): Promise<[Name]Response[]> {
    return this.prisma.[name].findMany()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    return this.prisma.[name].findUnique({
      where: { id }
    })
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    return this.prisma.[name].create({ data })
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    try {
      return await this.prisma.[name].update({
        where: { id },
        data
      })
    } catch (error) {
      return null
    }
  }

  async delete(id: string): Promise<void> {
    await this.prisma.[name].delete({
      where: { id }
    })
  }
}
```

3. **Update** `src/modules/[name]/[name].service.ts` with CRUD methods:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Logger } from 'pino'
import { [Name]Repository } from './[name].repository'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Service {
  private repository: [Name]Repository

  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {
    this.repository = new [Name]Repository(prisma)
  }

  async findAll(): Promise<[Name]Response[]> {
    this.logger.info('Fetching all [name]s')
    return this.repository.findAll()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    this.logger.info({ id }, 'Fetching [name] by id')
    return this.repository.findById(id)
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    this.logger.info({ data }, 'Creating [name]')
    const item = await this.repository.create(data)
    this.logger.info({ id: item.id }, '[Name] created')
    return item
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    this.logger.info({ id, data }, 'Updating [name]')
    return this.repository.update(id, data)
  }

  async delete(id: string): Promise<void> {
    this.logger.info({ id }, 'Deleting [name]')
    await this.repository.delete(id)
  }
}
```

4. **Create** `src/modules/[name]/tests/[name].repository.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Repository } from '../[name].repository'
import { prisma } from '$/core/prisma'
import { create[Name] } from '$/test/factories/[name].factory'

describe('[Name]Repository', () => {
  let repository: [Name]Repository

  beforeEach(() => {
    repository = new [Name]Repository(prisma)
  })

  it('should find all [name]s', async () => {
    // Arrange
    await create[Name]()
    await create[Name]()

    // Act
    const items = await repository.findAll()

    // Assert
    expect(items).toHaveLength(2)
  })

  it('should find [name] by id', async () => {
    // Arrange
    const item = await create[Name]()

    // Act
    const found = await repository.findById(item.id)

    // Assert
    expect(found?.id).toBe(item.id)
  })
})
```

---

### `make:model [name]`

Creates or updates a Prisma schema file.

**If** `prisma/models/[module].prisma` exists where module is inferred from context or explicitly provided:

- Add the model to the existing file

**Otherwise** create `prisma/models/[name].prisma`:

```prisma
// This file is part of the multi-file Prisma schema.
// Learn more: https://pris.ly/d/prisma-schema

model [Name] {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Add fields here
}
```

**After creating the model:**

1. **Check if a module exists** with matching name (e.g., `user` module for `User` model)
2. **If module exists**, ask the user:
   ```
   ⚡ A module named '[name]' exists. Would you like to update [name].schemas.ts with auto-generated Prisma Zod types? (y/n)
   ```
3. **If user confirms**, update the schemas file to use generated types (see schemas pattern above)

**Also update** `prisma/schema.prisma` to include the generator if not present:

```prisma
generator zod {
  provider                         = "zod-prisma-types"
  output                           = "../src/generated/prisma/zod"
  createRelationValuesTypes        = true
  createPartialTypes               = true
  createOptionalDefaultValuesTypes = true
  createInputTypes                 = true
}
```

**Naming conventions:**

- Model name = PascalCase singular (e.g., `UserProfile`)
- Table will be auto-pluralized by Prisma

---

### `make:model [name] -f` (Factory flag)

Creates the model as above AND creates a test factory.

**Create** `src/test/factories/[name].factory.ts`:

```typescript
import { faker } from '@faker-js/faker'
import { prisma } from '$/core/prisma'
import type { [Name] } from '@prisma/client'

export async function create[Name](overrides?: Partial<[Name]>): Promise<[Name]> {
  return prisma.[name].create({
    data: {
      // Add default fields with faker
      // Example: name: faker.person.fullName(),
      ...overrides
    }
  })
}

export function build[Name](overrides?: Partial<[Name]>): [Name] {
  return {
    id: faker.string.uuid(),
    createdAt: new Date(),
    updatedAt: new Date(),
    // Add default fields with faker
    ...overrides
  }
}
```

---

### `make:job [name]`

Creates a background job in the global jobs folder.

**Create** `src/jobs/[name].job.ts`:

```typescript
import type { Job } from 'bullmq'
import { z } from 'zod'

// Define job data schema
export const [Name]JobDataSchema = z.object({
  // Define job payload here
})

export type [Name]JobData = z.infer<typeof [Name]JobDataSchema>

export const [name]Job = {
  name: '[name]',

  async process(job: Job<[Name]JobData>) {
    const { data } = job

    // Job processing logic here

    return { success: true }
  },

  options: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    }
  }
}
```

**Also add** to `src/jobs/index.ts` (create if doesn't exist):

```typescript
export { [name]Job } from './[name].job'
```

---

### `make:job [name] -m [module]` (Module flag)

Creates the job inside a module's jobs folder.

**Create** `src/modules/[module]/jobs/[name].job.ts` with same content as above.

---

### `make:mail [name]`

Creates an email template in the global mails folder.

**Create** `src/core/mails/[name].mail.ts`:

```typescript
import { mail } from '$/core/mail'
import { z } from 'zod'

// Define email data schema
export const [Name]EmailDataSchema = z.object({
  to: z.string().email(),
  // Add other fields like: name, token, etc.
})

export type [Name]EmailData = z.infer<typeof [Name]EmailDataSchema>

export async function send[Name]Email(data: [Name]EmailData) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>[Email Title]</title>
      </head>
      <body>
        <h1>Hello!</h1>
        <p>This is the [name] email template.</p>
      </body>
    </html>
  `

  return mail.send({
    to: data.to,
    subject: '[Email Subject]',
    html
  })
}
```

---

### `make:mail [name] -m [module]` (Module flag)

Creates the email template inside a module.

**Create** `src/modules/[module]/[name].mail.ts` with same content as above, adjusting the import path for mail.

---

### `make:factory [model]`

Creates a test factory for an existing Prisma model.

**Create** `src/test/factories/[model].factory.ts` with the same content as shown in `make:model -f`.

**Note:** The model must already exist in Prisma schema.

---

alias\*\* for imports from src directory

- `# CLI.md - Aery Generator Commands for LLMs

## Overview

This document provides exact instructions for LLMs to generate Aery code structures. When a user types a command like `make:module auth`, follow these instructions precisely.

## Commands

### `make:module [name]`

Creates a new feature module with minimal structure.

**Files to create:**

1. `src/modules/[name]/[name].routes.ts`:

```typescript
import { aery } from '$/core/factory'

export const [name]Router = aery()

// Routes will be defined here
```

2. `src/modules/[name]/[name].service.ts`:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Logger } from 'pino'

export class [Name]Service {
  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {}

  // Service methods will be defined here
}
```

3. `src/modules/[name]/[name].schemas.ts`:

**If a Prisma model exists** with matching name (e.g., `User` model for `user` module):

```typescript
import { z } from 'zod'
import {
  [Name]Schema,
  [Name]CreateInputSchema,
  [Name]UpdateInputSchema
} from '$/generated/prisma/zod'

// Custom request schemas (extend or customize as needed)
export const Create[Name]RequestSchema = [Name]CreateInputSchema.extend({
  // Add custom validations here
})

export const Update[Name]RequestSchema = [Name]UpdateInputSchema.extend({
  // Add custom validations here
})

// ============ Generated Types ============
// These are auto-generated from Prisma schema
export { [Name]Schema as [Name]ResponseSchema } from '$/generated/prisma/zod'

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

**Console output:** ✨ Auto-inferred schemas from Prisma model '[Name]'

**If no Prisma model exists**:

```typescript
import { z } from 'zod'

// Request schemas
export const Create[Name]RequestSchema = z.object({
  // Define fields here
})

export const Update[Name]RequestSchema = z.object({
  // Define fields here
})

// Response schemas
export const [Name]ResponseSchema = z.object({
  id: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
})

// Type exports
export type Create[Name]Request = z.infer<typeof Create[Name]RequestSchema>
export type Update[Name]Request = z.infer<typeof Update[Name]RequestSchema>
export type [Name]Response = z.infer<typeof [Name]ResponseSchema>
```

4. `src/modules/[name]/tests/[name].service.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Service } from '../[name].service'
import { createMockBindings } from '$/../test/helpers'
import type { AppBindings } from '$/core/types'

describe('[Name]Service', () => {
  let service: [Name]Service
  let bindings: AppBindings

  beforeEach(() => {
    bindings = createMockBindings()
    service = new [Name]Service(bindings.prisma, bindings.logger)
  })

  it('should create a [name]', async () => {
    // TODO: Implement test
    expect(true).toBe(true)
  })
})
```

**Also do:**

- Import and mount the router in `src/app.ts`:

  ```typescript
  import { [name]Router } from './modules/[name]/[name].routes'

  // In createApp function, add:
  app.route('/[name]', [name]Router)
  ```

**Naming conventions:**

- `[name]` = lowercase, kebab-case (e.g., `user-profile`)
- `[Name]` = PascalCase (e.g., `UserProfile`)

## Setup Instructions

### Initial Setup

1. Install `zod-prisma-types`:

   ```bash
   pnpm add -D zod-prisma-types
   ```

2. Add the generator to `prisma/schema.prisma`:

   ```prisma
   generator zod {
     provider                         = "zod-prisma-types"
     output                           = "../src/generated/prisma/zod"
     createRelationValuesTypes        = true
     createPartialTypes               = true
     createOptionalDefaultValuesTypes = true
     createInputTypes                 = true
   }
   ```

3. After any Prisma schema changes, run:
   ```bash
   pnpm prisma generate
   ```

---

### `make:module [name] -r` (Resource flag)

Creates a full CRUD module with all the files from basic `make:module` PLUS:

**Additional files:**

1. **Update** `src/modules/[name]/[name].routes.ts` with CRUD routes:

```typescript
import { zValidator } from '@hono/zod-validator'
import { aery } from '$/core/factory'
import { [Name]Service } from './[name].service'
import { Create[Name]RequestSchema, Update[Name]RequestSchema } from './[name].schemas'
import { NotFoundError } from '$/core/errors'

export const [name]Router = aery()

// GET /[name] - List all
[name]Router.get('/', async (c) => {
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const items = await service.findAll()

  return c.json({ ok: true, data: items })
})

// GET /[name]/:id - Get one
[name]Router.get('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  const item = await service.findById(id)

  if (!item) {
    throw new NotFoundError('[Name]')
  }

  return c.json({ ok: true, data: item })
})

// POST /[name] - Create
[name]Router.post('/',
  zValidator('json', Create[Name]RequestSchema),
  async (c) => {
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.create(data)

    return c.json({ ok: true, data: item }, 201)
  }
)

// PUT /[name]/:id - Update
[name]Router.put('/:id',
  zValidator('json', Update[Name]RequestSchema),
  async (c) => {
    const id = c.req.param('id')
    const data = c.req.valid('json')
    const service = new [Name]Service(c.get('prisma'), c.get('logger'))
    const item = await service.update(id, data)

    if (!item) {
      throw new NotFoundError('[Name]')
    }

    return c.json({ ok: true, data: item })
  }
)

// DELETE /[name]/:id - Delete
[name]Router.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const service = new [Name]Service(c.get('prisma'), c.get('logger'))
  await service.delete(id)

  return c.json({ ok: true })
})
```

2. **Create** `src/modules/[name]/[name].repository.ts`:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Repository {
  constructor(private prisma: PrismaClient) {}

  async findAll(): Promise<[Name]Response[]> {
    return this.prisma.[name].findMany()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    return this.prisma.[name].findUnique({
      where: { id }
    })
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    return this.prisma.[name].create({ data })
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    try {
      return await this.prisma.[name].update({
        where: { id },
        data
      })
    } catch (error) {
      return null
    }
  }

  async delete(id: string): Promise<void> {
    await this.prisma.[name].delete({
      where: { id }
    })
  }
}
```

3. **Update** `src/modules/[name]/[name].service.ts` with CRUD methods:

```typescript
import type { PrismaClient } from '@prisma/client'
import type { Logger } from 'pino'
import { [Name]Repository } from './[name].repository'
import type { Create[Name]Request, Update[Name]Request, [Name]Response } from './[name].schemas'

export class [Name]Service {
  private repository: [Name]Repository

  constructor(
    private prisma: PrismaClient,
    private logger: Logger
  ) {
    this.repository = new [Name]Repository(prisma)
  }

  async findAll(): Promise<[Name]Response[]> {
    this.logger.info('Fetching all [name]s')
    return this.repository.findAll()
  }

  async findById(id: string): Promise<[Name]Response | null> {
    this.logger.info({ id }, 'Fetching [name] by id')
    return this.repository.findById(id)
  }

  async create(data: Create[Name]Request): Promise<[Name]Response> {
    this.logger.info({ data }, 'Creating [name]')
    const item = await this.repository.create(data)
    this.logger.info({ id: item.id }, '[Name] created')
    return item
  }

  async update(id: string, data: Update[Name]Request): Promise<[Name]Response | null> {
    this.logger.info({ id, data }, 'Updating [name]')
    return this.repository.update(id, data)
  }

  async delete(id: string): Promise<void> {
    this.logger.info({ id }, 'Deleting [name]')
    await this.repository.delete(id)
  }
}
```

4. **Create** `src/modules/[name]/tests/[name].repository.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { [Name]Repository } from '../[name].repository'
import { prisma } from '$/core/prisma'
import { create[Name] } from '$/test/factories/[name].factory'

describe('[Name]Repository', () => {
  let repository: [Name]Repository

  beforeEach(() => {
    repository = new [Name]Repository(prisma)
  })

  it('should find all [name]s', async () => {
    // Arrange
    await create[Name]()
    await create[Name]()

    // Act
    const items = await repository.findAll()

    // Assert
    expect(items).toHaveLength(2)
  })

  it('should find [name] by id', async () => {
    // Arrange
    const item = await create[Name]()

    // Act
    const found = await repository.findById(item.id)

    // Assert
    expect(found?.id).toBe(item.id)
  })
})
```

---

### `make:model [name]`

Creates or updates a Prisma schema file.

**If** `prisma/models/[module].prisma` exists where module is inferred from context or explicitly provided:

- Add the model to the existing file

**Otherwise** create `prisma/models/[name].prisma`:

```prisma
// This file is part of the multi-file Prisma schema.
// Learn more: https://pris.ly/d/prisma-schema

model [Name] {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Add fields here
}
```

**After creating the model:**

1. **Check if a module exists** with matching name (e.g., `user` module for `User` model)
2. **If module exists**, ask the user:
   ```
   ⚡ A module named '[name]' exists. Would you like to update [name].schemas.ts with auto-generated Prisma Zod types? (y/n)
   ```
3. **If user confirms**, update the schemas file to use generated types (see schemas pattern above)

**Also update** `prisma/schema.prisma` to include the generator if not present:

```prisma
generator zod {
  provider                         = "zod-prisma-types"
  output                           = "../src/generated/prisma/zod"
  createRelationValuesTypes        = true
  createPartialTypes               = true
  createOptionalDefaultValuesTypes = true
  createInputTypes                 = true
}
```

**Naming conventions:**

- Model name = PascalCase singular (e.g., `UserProfile`)
- Table will be auto-pluralized by Prisma

---

### `make:model [name] -f` (Factory flag)

Creates the model as above AND creates a test factory.

**Create** `src/test/factories/[name].factory.ts`:

```typescript
import { faker } from '@faker-js/faker'
import { prisma } from '$/core/prisma'
import type { [Name] } from '@prisma/client'

export async function create[Name](overrides?: Partial<[Name]>): Promise<[Name]> {
  return prisma.[name].create({
    data: {
      // Add default fields with faker
      // Example: name: faker.person.fullName(),
      ...overrides
    }
  })
}

export function build[Name](overrides?: Partial<[Name]>): [Name] {
  return {
    id: faker.string.uuid(),
    createdAt: new Date(),
    updatedAt: new Date(),
    // Add default fields with faker
    ...overrides
  }
}
```

---

### `make:job [name]`

Creates a background job in the global jobs folder.

**Create** `src/jobs/[name].job.ts`:

```typescript
import type { Job } from 'bullmq'
import { z } from 'zod'

// Define job data schema
export const [Name]JobDataSchema = z.object({
  // Define job payload here
})

export type [Name]JobData = z.infer<typeof [Name]JobDataSchema>

export const [name]Job = {
  name: '[name]',

  async process(job: Job<[Name]JobData>) {
    const { data } = job

    // Job processing logic here

    return { success: true }
  },

  options: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    }
  }
}
```

**Also add** to `src/jobs/index.ts` (create if doesn't exist):

```typescript
export { [name]Job } from './[name].job'
```

---

### `make:job [name] -m [module]` (Module flag)

Creates the job inside a module's jobs folder.

**Create** `src/modules/[module]/jobs/[name].job.ts` with same content as above.

---

### `make:mail [name]`

Creates an email template in the global mails folder.

**Create** `src/core/mails/[name].mail.ts`:

```typescript
import { mail } from '$/core/mail'
import { z } from 'zod'

// Define email data schema
export const [Name]EmailDataSchema = z.object({
  to: z.string().email(),
  // Add other fields like: name, token, etc.
})

export type [Name]EmailData = z.infer<typeof [Name]EmailDataSchema>

export async function send[Name]Email(data: [Name]EmailData) {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>[Email Title]</title>
      </head>
      <body>
        <h1>Hello!</h1>
        <p>This is the [name] email template.</p>
      </body>
    </html>
  `

  return mail.send({
    to: data.to,
    subject: '[Email Subject]',
    html
  })
}
```

---

### `make:mail [name] -m [module]` (Module flag)

Creates the email template inside a module.

**Create** `src/modules/[module]/[name].mail.ts` with same content as above, adjusting the import path for mail.

---

### `make:factory [model]`

Creates a test factory for an existing Prisma model.

**Create** `src/test/factories/[model].factory.ts` with the same content as shown in `make:model -f`.

**Note:** The model must already exist in Prisma schema.

---

maps to `src/` (e.g., `$/core/errors` instead of `../../core/errors`)

- Only use relative imports (`./`) within the same module

### Naming Conventions

- **File names**: Always use kebab-case (e.g., `user-profile.service.ts`)
- **Class names**: Always use PascalCase (e.g., `UserProfileService`)
- **Variable names**: Use camelCase (e.g., `userProfile`)
- **Route paths**: Use kebab-case (e.g., `/user-profile`)

### Error Handling

- Always throw `AppError` subclasses from `$/core/errors`
- Common errors: `NotFoundError`, `ValidationError`, `AuthError`

### Type Safety

- Always define Zod schemas for request/response validation
- Export inferred types from schemas
- Use `c.get()` for accessing injected dependencies

### Testing

- Every module should have a `tests/` folder
- Test files should match the pattern `[name].test.ts`
- Use `createMockBindings()` for unit tests
- Use real Prisma client for repository tests
