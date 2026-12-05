
export interface IPaginate<T> {
    count: number;
    limit: number;
    page: number;
    pages: number;
    docs: T[]
}
