import { Request } from "express";

export const getIssure = (req: Request): string => {
    return `${req.protocol}://${req.get('host')}`;
}