
import express from "express";
import { createServer } from "node:http";
import "./config/env.js";
import mongoose from "mongoose";
import meetingRoutes from "./routes/meeting.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

import {
    securityHeaders,
    corsMiddleware,
    parseCookies
} from "./middleware/security.middleware.js";

import { connectToSocket } from "./controllers/socketManager.js";
import userRoutes from "./routes/users.routes.js";

const app = express();
const server = createServer(app);
const io = connectToSocket(server);
app.set("io", io);

app.set("port", process.env.PORT || 8000);

app.disable("x-powered-by");

app.use(securityHeaders);
app.use(corsMiddleware);

app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({
    limit: "1mb",
    extended: true
}));

app.use(parseCookies);

app.use("/api/v1/users", userRoutes);

app.get("/home", (req, res) => {
    return res.json({ hello: "World" });
});

app.use(errorHandler);
app.use("/api/v1/meetings", meetingRoutes);

const start = async () => {
    try {

        const connectionDb = await mongoose.connect(
            process.env.MONGO_URL,
            {
                dbName: process.env.MONGO_DB_NAME || "meetii"
            }
        );

        console.log(
            `MONGO CONNECTED DB Host: ${connectionDb.connection.host}`
        );

        console.log(
            `Connected to database: ${connectionDb.connection.name}`
        );

        server.listen(app.get("port"), () => {
            console.log(`LISTENING ON PORT ${app.get("port")}`);
        });

    } catch (error) {
        console.error("MongoDB Connection Error:", error.name);
        process.exit(1);
    }
};

start();
