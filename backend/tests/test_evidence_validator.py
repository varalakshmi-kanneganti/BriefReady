import pytest

from app.validators.evidence_validator import validate_evidence_quote


@pytest.mark.parametrize(
    ("original", "quote", "expected"),
    [
        (
            "Customers can browse products.",
            "browse products",
            True,
        ),
        (
            "Customers can browse products.",
            "browse   products",
            True,
        ),
        (
            "Customers can browse products.",
            "online payment processing",
            False,
        ),
        (
            "Customers can browse products.",
            "",
            False,
        ),
        (
            "   ",
            "browse products",
            False,
        ),
    ],
)
def test_validate_evidence_quote(original, quote, expected):
    assert validate_evidence_quote(original, quote) is expected


def test_quote_matching_is_case_sensitive():
    original = "Customers can Browse Products."

    assert validate_evidence_quote(original, "browse products") is False