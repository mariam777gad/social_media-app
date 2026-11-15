"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const config_js_1 = require("./config.js");
const connection_db_js_1 = require("./DB/connection.db.js");
const index_js_1 = require("./modules/user/index.js");
const cors_1 = __importDefault(require("cors"));
const app = (0, express_1.default)();
(0, connection_db_js_1.bootstrapDB)(app, config_js_1.PORT);
var corsOptions = {
    origin: function (origin, callback) {
        if (!config_js_1.ORIGIN.includes(origin)) {
            callback(new Error("Unautharized origin", { cause: { status: 401 } }), config_js_1.ORIGIN);
        }
        else {
            callback(null, config_js_1.ORIGIN);
        }
    }
};
app.use((0, cors_1.default)(), express_1.default.json());
app.all('/', async (req, res, next) => {
    return res.status(200).json({ message: 'Hello World!' });
});
app.use("/auth", modules_1.AuthenticationController);
app.use("/user", index_js_1.UserController);
app.use(middleware_1.globalErrorHandler);
