import express from "express";
import { AuthenticationController } from "./modules";
import { globalErrorHandler } from "./middleware";
import { ORIGIN, PORT } from "./config.js";
import { bootstrapDB } from "./DB/connection.db.js";
import { UserController } from "./modules/user/index.js";
import cors from 'cors'

const app: express.Application = express();

bootstrapDB(app, PORT);

var corsOptions = {
    origin: function (origin:string, callback:Function) {

        if (!ORIGIN.includes(origin)) {
            callback(new Error("Unautharized origin", { cause: { status: 401 } }), ORIGIN)
        } else {
            callback(null, ORIGIN)
        }
    }
}

app.use(cors() ,express.json());

app.all('/', async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
    return res.status(200).json({ message: 'Hello World!' });
});

app.use("/auth", AuthenticationController)
app.use("/user", UserController)


app.use(globalErrorHandler)

