=====================================================================

Prompt : Asked Gemini - How do you connect to a MongoDB from Typescript ?
Outcome : 

The standard way is to use the official MongoDB Node.js driver (mongodb), which ships with built-in TypeScript types—so you don't need a separate @types/mongodb package. (As of December 2026, the latest release is 7.10.1, and v7.x requires Node.js v20.19.0 or newer.)

1. Install Dependencies
   npm install mongodb dotenv
   
2. Add your connection string to .env
   Keep your URI out of source control by putting it in a .env file and adding .env to .gitignore

# Local standalone MongoDB (default port 27017)
MONGODB_URI=mongodb://localhost:27017

# Or MongoDB Atlas
# MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority

3. Connect and run typed queries
   Create a TypeScript file (e.g., src/index.ts):

import { MongoClient, ServerApiVersion } from "mongodb";
import * as dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI;
if (!uri) {
throw new Error("Missing MONGODB_URI environment variable");
}

// Stable API (serverApi) options are mainly recommended for MongoDB Atlas.
// For a local deployment, `new MongoClient(uri)` is enough.
const client = new MongoClient(uri, {
serverApi: {
version: ServerApiVersion.v1,
strict: true,
deprecationErrors: true,
},
});

interface User {
name: string;
email: string;
}

async function run() {
try {
// Explicit connect() is optional since v4.7, but useful for verifying startup
await client.connect();
await client.db("admin").command({ ping: 1 });
console.log("Connected to MongoDB!");

    const db = client.db("my_app");
    const users = db.collection<User>("users");

    await users.insertOne({ name: "Ada", email: "ada@example.com" });
    const found = await users.findOne({ email: "ada@example.com" });

    // `_id` is automatically inferred as ObjectId on reads
    console.log(found?._id, found?.name);
} finally {
// Only close on script exit or graceful shutdown
await client.close();
}
}

run().catch(console.error);


=====================================================================