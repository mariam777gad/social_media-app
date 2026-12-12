"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const config_1 = require("./config");
const connection_db_1 = require("./DB/connection.db");
const cors_1 = __importDefault(require("cors"));
const service_1 = require("./common/service");
const node_util_1 = require("node:util");
const node_stream_1 = require("node:stream");
const s3ResponsePip = (0, node_util_1.promisify)(node_stream_1.pipeline);
const app = (0, express_1.default)();
(0, connection_db_1.bootstrapDB)(app, config_1.PORT);
var corsOptions = {
    origin: function (origin, callback) {
        if (!config_1.ORIGIN.includes(origin)) {
            callback(new Error("Unautharized origin", { cause: { status: 401 } }), config_1.ORIGIN);
        }
        else {
            callback(null, config_1.ORIGIN);
        }
    }
};
app.use((0, cors_1.default)(), express_1.default.json());
app.use('/assets', express_1.default.static("./assets"));
app.get('/uploads/pre-signed/*path', async (req, res, next) => {
    const Key = req.params.path.join('/');
    const { download = "false", filename = req.params.path.pop() } = req.query;
    const url = await service_1.cloudService.createPreSignedFeatchAssetLink({ Key, download, filename });
    return res.status(200).json({ message: 'Done', url });
});
app.get('/uploads/*path', async (req, res, next) => {
    const Key = req.params.path.join('/');
    const { download = false, filename = req.params.path.pop() } = req.query;
    const { Body } = await service_1.cloudService.getAsset({ Key });
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    if (download == "true") {
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    }
    return await s3ResponsePip(Body, res);
});
app.all('/', async (req, res, next) => {
    return res.status(200).json({ message: 'Hello World!' });
});
app.post('/send-notification', async (req, res, next) => {
    const token = req.body.token;
    console.log({ token });
    await service_1.notificationFCMService.sendNotification({ token, notification: { body: "Hello World!!!!!!!!!", title: "Notification Test" } });
    return res.status(200).json({ message: 'Hello World!' });
});
app.use("/auth", modules_1.AuthenticationController);
app.use("/user", modules_1.UserController);
app.use("/notification", modules_1.NotificationController);
app.use("/follow", modules_1.FollowController);
app.use("/friend", modules_1.FriendController);
app.use("/post", modules_1.PostController);
app.use("/comment", modules_1.CommentController);
app.use(middleware_1.globalErrorHandler);
