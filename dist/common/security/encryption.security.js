"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decryption = exports.encryption = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const config_js_1 = require("../../config.js");
const encryption = async (plainText) => {
    const iv = node_crypto_1.default.randomBytes(config_js_1.ENC_IV);
    const cipherText = node_crypto_1.default.createCipheriv("aes-256-cbc", config_js_1.ENC_KEY, iv);
    let encryptedData = cipherText.update(plainText, "utf-8", 'hex');
    encryptedData += cipherText.final('hex');
    return `${iv.toString('hex')}::${encryptedData}`;
};
exports.encryption = encryption;
const decryption = async (cipherText) => {
    const [iv, encryptedData] = cipherText.split('::');
    const IV = Buffer.from(iv, 'hex');
    const plainText = node_crypto_1.default.createDecipheriv('aes-256-cbc', config_js_1.ENC_KEY, IV);
    let decryptedData = plainText.update(encryptedData, 'hex', 'utf-8');
    decryptedData += plainText.final('utf-8');
    return decryptedData;
};
exports.decryption = decryption;
