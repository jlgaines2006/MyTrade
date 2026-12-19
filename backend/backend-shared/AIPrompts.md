## 1. Connecting to MongoDB from TypeScript

### Prompt

Asked Gemini:

> How do you connect to a MongoDB from TypeScript?

### Outcome

You can connect to MongoDB from TypeScript using either:

- **Official MongoDB Node.js Driver** — Lightweight, native queries with TypeScript generics.
- **Mongoose** — An Object Data Modeling (ODM) library with runtime schema validation.

Both libraries include built-in TypeScript type definitions, so you do not need to install separate `@types` packages.

### Environment Configuration

Store your connection string in a `.env` file at your project root so credentials stay out of version control. Ensure `.env` is included in `.gitignore`.

```env
MONGODB_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority"
DB_NAME="myDatabase"
```

### Option 1: Official MongoDB Node.js Driver

Use the native driver when you want direct access to MongoDB features, minimal overhead, and compile-time type safety via TypeScript interfaces.

#### Step 1: Install Dependencies

```bash
npm install mongodb dotenv
```

#### Step 2: Connect and Type Your Collection

**File:** `src/db.ts`

Passing an interface to `db.collection<T>()` provides type checking on queries and inserts while automatically handling MongoDB's `_id` (`ObjectId`) field.

```typescript
import { MongoClient, Collection } from "mongodb";
import * as dotenv from "dotenv";

dotenv.config();

// 1. Define your document shape
export interface User {
    name: string;
    email: string;
    createdAt: Date;
}

const uri = process.env.MONGODB_URI!;
const dbName = process.env.DB_NAME!;

const client = new MongoClient(uri);

export async function connectToDatabase(): Promise<Collection<User>> {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db(dbName);
    return db.collection<User>("users");
}

// Example usage
async function run() {
    try {
        const users = await connectToDatabase();

        // Type-checked insert (_id is automatically optional)
        await users.insertOne({
            name: "Ada Lovelace",
            email: "ada@example.com",
            createdAt: new Date(),
        });

        // Type-checked query (returns User with _id: ObjectId)
        const user = await users.findOne({
            email: "ada@example.com"
        });

        console.log(user?.name);
    } finally {
        await client.close();
    }
}

run().catch(console.error);
```

---

## 2. Injecting a Controller Loader into an HttpListener

### Prompt

Asked Gemini:

> I am writing an HttpListener that listens for API calls using Express.
> In Node.js and TypeScript, how do I inject a method that loads the
> controllers?

### Outcome

In TypeScript, you inject a method into a class by defining a function type signature for your controller loader and passing an implementation of that function into `HttpListener` via constructor dependency injection.

This keeps `HttpListener` decoupled from your specific routes while guaranteeing that middleware, such as `express.json()`, is registered before any controller routes are mounted.

### Step 1: Define the HttpListener and Loader Type

**File:** `src/HttpListener.ts`

Define a `ControllerLoader` type that accepts an Express `Application` instance, then accept that function in your constructor.

```typescript
import express, { Application } from "express";
import { Server } from "http";

// 1. Define the signature of the method to be injected
export type ControllerLoader = (
    app: Application
) => void | Promise<void>;

export class HttpListener {
    private readonly app: Application;
    private server?: Server;

    // 2. Inject the controller-loading method via the constructor
    constructor(
        private readonly loadControllers: ControllerLoader
    ) {
        this.app = express();
    }

    private configureMiddleware(): void {
        this.app.use(express.json());
    }

    public async start(port: number): Promise<void> {
        this.configureMiddleware();

        // 3. Invoke the injected method after base middleware is ready
        await this.loadControllers(this.app);

        this.server = this.app.listen(port, () => {
            console.log(`HttpListener running on port ${port}`);
        });
    }

    public stop(): void {
        this.server?.close();
    }
}
```

### Step 2: Implement the Controller Loader Method

**File:** `src/loaders/loadControllers.ts`

Write a function that matches the `ControllerLoader` signature.

If your controllers depend on services or a database connection, wrap the loader in a factory function so dependencies stay cleanly injected.

```typescript
import {
    Application,
    Router,
    Request,
    Response
} from "express";

import { ControllerLoader } from "../HttpListener";

// Example controller factory
function createUserRouter(): Router {
    const router = Router();

    router.get("/", (_req: Request, res: Response) => {
        res.json([
            { id: 1, name: "Ada Lovelace" }
        ]);
    });

    return router;
}

// Concrete method matching ControllerLoader
export const registerControllers: ControllerLoader = (
    app: Application
) => {
    app.use("/api/users", createUserRouter());

    // Mount additional controllers here:
    // app.use("/api/orders", createOrderRouter());
};
```

> **Tip:** If you need to pass a database client or service layer into
> your controllers, return a `ControllerLoader` from a factory.

```typescript
export const createControllerLoader = (
    db: Db
): ControllerLoader => (app) => {
    // Register controllers using the database instance.
};
```

### Step 3: Wire Everything in Your Composition Root

**File:** `src/server.ts`

Pass the method reference directly into `new HttpListener(...)` when bootstrapping your application.

```typescript
import { HttpListener } from "./HttpListener";
import {
    registerControllers
} from "./loaders/loadControllers";

async function bootstrap() {
    // Inject the method into HttpListener
    const listener = new HttpListener(registerControllers);

    await listener.start(3000);
}

bootstrap().catch(console.error);
```

### Key Benefits of This Pattern

- **Strict lifecycle ordering**

  `HttpListener` controls when `loadControllers` runs, preventing bugs where routes execute before body parsers or authentication middleware.

- **Synchronous or asynchronous support**

  Typing the return value as `void | Promise<void>` allows your injected method to use dynamic `import()` calls if you later auto-discover controller files from a folder.

- **Isolated testing**

  In unit tests, you can pass a lightweight inline stub to test server startup and middleware without loading your entire API.

  ```typescript
  new HttpListener((app) => {
      app.get("/ping", (_req, res) => {
          res.send("pong");
      });
  });
  ```

---

## 3. Saving Data to MongoDB

### Prompt

Asked Gemini:

> How do you save data to a MongoDB database?

### Outcome

To save data to MongoDB in your Express and TypeScript setup, call `collection.insertOne()` or `collection.insertMany()` using the native MongoDB driver.

Pass your connected `Db` instance into your `ControllerLoader` factory so routes stay decoupled from database initialization.

### Step 1: Create a Controller That Inserts Documents

**File:** `src/controllers/userController.ts`

Typed collections, such as `db.collection<User>("users")`, provide compile-time document shape checking and return the generated `ObjectId` via `result.insertedId`.

```typescript
import { Router, Request, Response } from "express";
import { Db, ObjectId } from "mongodb";

export interface User {
    _id?: ObjectId;
    name: string;
    email: string;
    createdAt: Date;
}

export function createUserRouter(db: Db): Router {
    const router = Router();
    const users = db.collection<User>("users");

    router.post("/", async (req: Request, res: Response) => {
        try {
            const { name, email } = req.body;

            if (!name || !email) {
                res.status(400).json({
                    error: "name and email are required"
                });

                return;
            }

            const newUser: User = {
                name,
                email,
                createdAt: new Date(),
            };

            const result = await users.insertOne(newUser);

            res.status(201).json({
                id: result.insertedId,
                ...newUser,
            });
        } catch (error) {
            console.error("Failed to save user:", error);

            res.status(500).json({
                error: "Internal server error"
            });
        }
    });

    return router;
}
```

> **Note:** To insert multiple documents in a single round-trip,
> pass an array to `insertMany()`.

```typescript
await users.insertMany([
    {
        name: "Ada Lovelace",
        email: "ada@example.com",
        createdAt: new Date()
    },
    {
        name: "Alan Turing",
        email: "alan@example.com",
        createdAt: new Date()
    }
]);
```

### Step 2: Inject Db into Your ControllerLoader

**File:** `src/loaders/loadControllers.ts`

Wrap your route registration inside a factory that accepts `Db` and returns a `ControllerLoader` matching your `HttpListener` constructor.

```typescript
import { Application } from "express";
import { Db } from "mongodb";

import { ControllerLoader } from "../HttpListener";
import {
    createUserRouter
} from "../controllers/userController";

export const createControllerLoader = (
    db: Db
): ControllerLoader => {
    return (app: Application) => {
        app.use("/api/users", createUserRouter(db));
    };
};
```

### Step 3: Connect Once and Inject into HttpListener

**File:** `src/server.ts`

Open the `MongoClient` connection once at startup, pass the `Db` handle into `createControllerLoader(db)`, and inject the resulting loader into `HttpListener`.

```typescript
import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";

import { HttpListener } from "./HttpListener";
import {
    createControllerLoader
} from "./loaders/loadControllers";

dotenv.config();

async function bootstrap() {
    const client = new MongoClient(process.env.MONGODB_URI!);

    await client.connect();

    console.log("Connected to MongoDB");

    const db = client.db(process.env.DB_NAME);
    const loadControllers = createControllerLoader(db);

    const listener = new HttpListener(loadControllers);

    await listener.start(3000);

    // Graceful shutdown
    process.on("SIGINT", async () => {
        listener.stop();

        await client.close();

        process.exit(0);
    });
}

bootstrap().catch(console.error);
```