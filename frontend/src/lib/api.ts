
import type {
    AnalysisRequest,
    AnalysisResponse,
} from "@/types/analysis";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
    "http://127.0.0.1:8000";

interface ApiErrorResponse {
    detail?: {
        code?: string;
        message?: string;
    } | string;
}

export class ApiError extends Error {
    status: number;
    code: string;

    constructor(message: string, status: number, code = "API_ERROR") {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
    }
}

export async function analyzeClientRequest(
    clientRequest: string,
    signal?: AbortSignal,
): Promise<AnalysisResponse> {
    const request: AnalysisRequest = {
        client_request: clientRequest,
    };

    let response: Response;

    try {
        response = await fetch(`${API_BASE_URL}/api/v1/analysis`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(request),
            signal,
            cache: "no-store",
        });
    } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(
            "Unable to connect to BriefReady. Check that the backend is running and try again.",
            0,
            "NETWORK_ERROR",
        );
    }

    if (!response.ok) {
        let message = "Analysis could not be completed. Please try again.";
        let code = "ANALYSIS_FAILED";

        try {
            const errorData = (await response.json()) as ApiErrorResponse;

            if (typeof errorData.detail === "string") {
                message = errorData.detail;
            } else if (errorData.detail) {
                message = errorData.detail.message || message;
                code = errorData.detail.code || code;
            }
        } catch {
            // Keep the safe fallback message when the error body is not JSON.
        }

        throw new ApiError(message, response.status, code);
    }

    try {
        return (await response.json()) as AnalysisResponse;
    } catch {
        throw new ApiError(
            "The backend returned an invalid response. Please try again.",
            response.status,
            "INVALID_RESPONSE",
        );
    }
}
