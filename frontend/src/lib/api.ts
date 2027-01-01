
import type {
    AnalysisRequest,
    AnalysisResponse,
} from "@/types/analysis";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
    "http://127.0.0.1:8000";

const ANALYSIS_TIMEOUT_MS = 90_000;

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

    const timeoutController = new AbortController();
    let timedOut = false;

    const timeoutId = setTimeout(() => {
        timedOut = true;
        timeoutController.abort();
    }, ANALYSIS_TIMEOUT_MS);

    const combinedSignal = signal
        ? AbortSignal.any([signal, timeoutController.signal])
        : timeoutController.signal;

    try {
        let response: Response;

        try {
            response = await fetch(`${API_BASE_URL}/api/v1/analysis`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(request),
                signal: combinedSignal,
                cache: "no-store",
            });
        } catch (error) {
            if (timedOut) {
                throw new ApiError(
                    "Analysis is taking longer than expected. Please check your connection and try again.",
                    408,
                    "REQUEST_TIMEOUT",
                );
            }

            if (error instanceof Error && error.name === "AbortError") {
                throw error;
            }

            throw new ApiError(
                "Unable to connect to BriefReady. Check your internet connection and try again.",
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
            } catch (error) {
                if (timedOut) {
                    throw new ApiError(
                        "Analysis is taking longer than expected. Please try again.",
                        408,
                        "REQUEST_TIMEOUT",
                    );
                }

                if (error instanceof Error && error.name === "AbortError") {
                    throw error;
                }

                // Keep the safe fallback message when the error body is not JSON.
            }

            throw new ApiError(message, response.status, code);
        }

        try {
            return (await response.json()) as AnalysisResponse;
        } catch (error) {
            if (timedOut) {
                throw new ApiError(
                    "Analysis is taking longer than expected. Please try again.",
                    408,
                    "REQUEST_TIMEOUT",
                );
            }

            if (error instanceof Error && error.name === "AbortError") {
                throw error;
            }

            throw new ApiError(
                "The backend returned an invalid response. Please try again.",
                response.status,
                "INVALID_RESPONSE",
            );
        }
    } finally {
        clearTimeout(timeoutId);
    }
}
