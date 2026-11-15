"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailEvent = void 0;
const node_events_1 = require("node:events");
const send_email_1 = require("./send.email");
const email_templetes_1 = require("./email.templetes");
const enum_1 = require("../../enum");
exports.emailEvent = new node_events_1.EventEmitter();
exports.emailEvent.on('sendEmail', async ({ recipients, subject = enum_1.EmailSubjectEnum.CONFIRM_EMAIL, data }) => {
    try {
        await (0, send_email_1.sendEmail)({
            ...recipients,
            subject,
            html: (0, email_templetes_1.verifyEmailTemplate)({ code: data.code, subject, title: data.title ?? subject })
        });
    }
    catch (err) {
        console.error("EMAIL EVENT ERROR:", err);
    }
});
