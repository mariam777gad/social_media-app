
export interface ISuccessResponse<T = any, Z = any> {
    message?: string;
    data?: T;
    status?: number;
    extra?: Z;
}