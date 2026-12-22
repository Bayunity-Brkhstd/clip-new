import unittest

from backend.services.key_rotator import parse_api_keys


class TestParseApiKeys(unittest.TestCase):
    def test_parses_multiple_delimiters_and_deduplicates(self):
        self.assertEqual(
            parse_api_keys(" key-one, key-two;key-one\nkey-three\t"),
            ["key-one", "key-two", "key-three"],
        )

    def test_empty_input_returns_no_keys(self):
        self.assertEqual(parse_api_keys(" , ; \n "), [])


if __name__ == "__main__":
    unittest.main()
