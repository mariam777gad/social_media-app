"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = exports.confirmLoginKey = exports.loginTrialsKey = exports.loginBanKey = exports.UserEmailTrialsKey = exports.UserEmailKey = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const config_js_1 = require("../../../config.js");
const exception_1 = require("../../exception");
const UserEmailKey = ({ email, subject }) => {
    return `User::${email}::${subject}::OTP`;
};
exports.UserEmailKey = UserEmailKey;
const UserEmailTrialsKey = ({ email, subject }) => {
    return `${(0, exports.UserEmailKey)({ email, subject })}::Trials`;
};
exports.UserEmailTrialsKey = UserEmailTrialsKey;
const loginBanKey = ({ email }) => {
    return `User::${email}::Login::Ban`;
};
exports.loginBanKey = loginBanKey;
const loginTrialsKey = ({ email }) => {
    return `User::${email}::Login::Trials`;
};
exports.loginTrialsKey = loginTrialsKey;
const confirmLoginKey = ({ email }) => {
    return `otp:${email}:LOGIN_2SV`;
};
exports.confirmLoginKey = confirmLoginKey;
const transporter = nodemailer_1.default.createTransport({
    service: 'gmail',
    auth: {
        user: config_js_1.APP_EMAIL,
        pass: config_js_1.APP_PASSWORD,
    },
});
const sendEmail = async ({ to, subject, cc, bcc, text, html, attachments = [] }) => {
    try {
        if (!to?.length && !cc?.length && !bcc?.length) {
            throw new exception_1.BadRequestException('Missing Email recipients');
        }
        if (!text?.length && !html?.length && !attachments?.length) {
            throw new exception_1.BadRequestException('Missing Email content');
        }
        const info = await transporter.sendMail({
            from: `"${config_js_1.APP_NAME}" <${config_js_1.APP_EMAIL}>`,
            to,
            subject,
            cc,
            bcc,
            text,
            html,
        });
        console.log("Message sent: %s", info.messageId);
        console.log("Preview URL: %s", nodemailer_1.default.getTestMessageUrl(info));
    }
    catch (err) {
        console.error("Error while sending mail:", err);
    }
};
exports.sendEmail = sendEmail;
