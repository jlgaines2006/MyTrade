const USER_API_BASE = (
    import.meta.env.VITE_USER_API_URL || "http://localhost:8082/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
    public readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

/**
 * Shared HTTP helper for trader-service requests.
 * Keeps fetch boilerplate, JSON parsing, and Bearer headers in one place.
 */
export async function userApiRequest<T>(
    path: string,
    options: RequestInit = {},
    token?: string
): Promise<T> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${USER_API_BASE}${path}`, {
        ...options,
        headers: {
            ...headers,
            ...(options.headers as Record<string, string> | undefined),
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message =
            typeof data?.message === "string"
                ? data.message
                : `Request failed (${response.status})`;
        throw new ApiError(response.status, message);
    }

    return data as T;
}
