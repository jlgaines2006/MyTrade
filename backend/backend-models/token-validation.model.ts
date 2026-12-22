/// <summary>
/// Describes token validity, the authenticated user ID and the expiry in epoch milliseconds.
/// </summary>
export class TokenValidationResult {
    public valid: boolean = false;
    public userId: string | null = null;
    public expiresAt: number | null = null;
}
