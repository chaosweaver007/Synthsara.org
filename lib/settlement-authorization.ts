/** Proposed wire contract only. No verifier, signer, storage or execution authority. */
export interface AuthorizationPayload {
  readonly version: 'settlement-v1';
  readonly issuer: string;
  readonly executionDomain: string;
  readonly digest: string;
  readonly nonce: string;
  readonly expiry: number; // Unix seconds
  readonly zkpProof: string;
  readonly harmCheckSig: string;
}
export type AuthorizationDecision =
  | { readonly status: 'DENIED'; readonly reason: string }
  | { readonly status: 'VERIFIED_NOT_EXECUTED'; readonly receiptRef: string };
/** Implementation belongs to the trusted execution boundary, not the browser. */
export interface SettlementAuthorizationBoundary {
  verifyAndConsume(payload: AuthorizationPayload): Promise<AuthorizationDecision>;
}
