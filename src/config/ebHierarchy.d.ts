export interface EbRank { rank: number; sigla: string; patente: string; categoria: string; escalao: string; tierOrder: number; cdpHours: number; roleId: string }
export declare const EB_GROUP_ID: number;
export declare const EB_GROUP_LINK: string;
export declare const EB_HIERARCHY: EbRank[];
export declare function bySigla(sigla: string): EbRank | undefined;
export declare function matchRole(role: { id?: string | number; name?: string; rank?: number } | null | undefined): EbRank | undefined;
export declare function isFreeSigla(sigla: string): boolean;
export declare function canTrain(issuer: EbRank | undefined, target: EbRank | undefined): boolean;
export declare function cdpRemainingMs(lastPromotionAt: string | null | undefined, cdpHours: number, now?: number): number;
