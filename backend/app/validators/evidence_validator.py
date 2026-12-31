
import re


def normalize_whitespace(text: str) -> str:
    """
    Normalize whitespace without changing the actual words.
    This allows line breaks and repeated spaces to differ.
    """
    return re.sub(r"\s+", " ", text).strip()


def validate_evidence_quote(
    original_request: str,
    evidence_quote: str,
) -> bool:
    """
    Check whether an evidence quotation exists in the
    original client request after whitespace normalization.

    This verifies quotation presence only.
    It does not verify semantic accuracy or meaning.
    """
    if not isinstance(original_request, str):
        return False

    if not isinstance(evidence_quote, str):
        return False

    normalized_original = normalize_whitespace(original_request)
    normalized_quote = normalize_whitespace(evidence_quote)

    if not normalized_original or not normalized_quote:
        return False

    return normalized_quote in normalized_original
