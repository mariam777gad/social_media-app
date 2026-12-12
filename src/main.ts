import express from "express";
import { AuthenticationController, NotificationController, UserController, FollowController, FriendController, PostController, CommentController } from "./modules";
import { globalErrorHandler } from "./middleware";
import { ORIGIN, PORT } from "./config";
import { bootstrapDB } from "./DB/connection.db";
import cors from 'cors'
import { cloudService, notificationFCMService } from "./common/service";
import { promisify } from 'node:util'
import { pipeline } from 'node:stream'

const s3ResponsePip = promisify(pipeline)

const app: express.Application = express();

bootstrapDB(app, PORT);

var corsOptions = {
    origin: function (origin: string, callback: Function) {

        if (!ORIGIN.includes(origin)) {
            callback(new Error("Unautharized origin", { cause: { status: 401 } }), ORIGIN)
        } else {
            callback(null, ORIGIN)
        }
    }
}
app.use(cors(), express.json());

app.use('/assets', express.static("./assets"))

app.get('/uploads/pre-signed/*path', async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join('/')
    const { download = "false", filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false", filename?: string }
    const url = await cloudService.createPreSignedFeatchAssetLink({ Key, download, filename })
    return res.status(200).json({ message: 'Done', url });
});

app.get('/uploads/*path', async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join('/')
    const { download = false, filename = (req.params.path as string[]).pop() } = req.query as { download?: "true" | "false", filename?: string }
    const { Body } = await cloudService.getAsset({ Key })

    res.set("Cross-Origin-Resource-Policy", "cross-origin")

    if (download == "true") {
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)

    }
    return await s3ResponsePip(Body as NodeJS.ReadableStream, res)
});

app.all('/', async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
    return res.status(200).json({ message: 'Hello World!' });
});

app.post('/send-notification', async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<express.Response> => {
    const token = req.body.token
    console.log({ token });
    await notificationFCMService.sendNotification({ token, notification: { body: "Hello World!!!!!!!!!", title: "Notification Test" } })
    return res.status(200).json({ message: 'Hello World!' });
});

app.use("/auth", AuthenticationController)
app.use("/user", UserController)
app.use("/notification", NotificationController)
app.use("/follow", FollowController)
app.use("/friend", FriendController)
app.use("/post", PostController)
app.use("/comment", CommentController)

app.use(globalErrorHandler)

