import mongoose from "mongoose";
import { DB_URI } from "../config.js";
import express from 'express';


export const bootstrapDB = async (app: express.Application, port: number) => {
    try {
        await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 })
        console.log(`DB Connected Successfully`);
        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        })
    } catch (error) {
        console.log(`Faild to connect DB ${error}`);
        process.exit(1)
    }
}