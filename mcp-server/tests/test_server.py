import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server

SAMPLE = {
    "id": "ring", "title": "Ring", "app": "Blender", "description": "Select edges.",
    "steps": [
        {"id": "rim", "title": "Select rim", "why": "Mark the boundary.",
         "shortcut": "2", "target": {"x": .3, "y": .4, "w": .1, "h": .2}},
        {"id": "bevel", "title": "Drag bevel", "why": "Round the joint.",
         "shortcut": "Ctrl+B", "target": {"x": .7, "y": .2, "w": .1, "h": .1}}
    ]
}


class TutorialTests(unittest.TestCase):
    def setUp(self):
        directory = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.object(server, "TUTORIALS", directory))
        (directory / "sample.json").write_text(json.dumps(SAMPLE), encoding="utf-8")

    def test_validate_and_discover(self):
        self.assertEqual(server.validate_tutorial(SAMPLE)["step_count"], 2)
        self.assertEqual(server.list_tutorials()[0]["id"], "ring")

    def test_schema_errors(self):
        for key, value in [("x", 1.1), ("h", 0), ("y", "0.5")]:
            with self.subTest(key=key):
                sample = copy.deepcopy(SAMPLE)
                sample["steps"][0]["target"][key] = value
                with self.assertRaisesRegex(ValueError, "target"):
                    server.validate_tutorial(sample)

    def test_duplicate_steps(self):
        sample = copy.deepcopy(SAMPLE)
        sample["steps"][0]["id"] = "bevel"
        with self.assertRaisesRegex(ValueError, "unique"):
            server.validate_tutorial(sample)

    def test_mock_grounding(self):
        self.assertEqual(server.ground_prompt("bevel", "ring")["step_id"], "bevel")
        # A mark within a known target takes precedence over the prompt.
        result = server.ground_prompt("bevel", "ring", server.ViewportPoint(x=.31, y=.42))
        self.assertEqual(result["step_id"], "rim")
        self.assertEqual(result["source"], "mock")
        self.assertEqual(result["tutorial"], SAMPLE)

    def test_unknown_and_empty(self):
        with self.assertRaisesRegex(ValueError, "Unknown tutorial"):
            server.ground_prompt("rim", "../server")
        with self.assertRaisesRegex(ValueError, "non-empty"):
            server.ground_prompt("  ", "ring")


class ProtocolTests(unittest.IsolatedAsyncioTestCase):
    async def test_stdio_tools(self):
        config = StdioServerParameters(command=sys.executable, args=[server.__file__, "--stdio"])
        async with stdio_client(config) as (read, write):
            async with ClientSession(read, write) as session:
                await session.initialize()
                tools = await session.list_tools()
                self.assertEqual({t.name for t in tools.tools}, {"list_tutorials", "validate_tutorial", "ground_prompt"})
                samples = server.catalog()
                self.assertTrue(samples, "Include at least one sample for the web and MCP demos")
                discovered = await session.call_tool("list_tutorials", {})
                self.assertFalse(discovered.isError)
                sample_id = next(iter(samples))
                grounded = await session.call_tool("ground_prompt", {
                    "tutorial_id": sample_id, "prompt": "Find the target", "point": {"x": .5, "y": .5}
                })
                self.assertFalse(grounded.isError)
                self.assertEqual(grounded.structuredContent["tutorial"], samples[sample_id])
                ok = await session.call_tool("validate_tutorial", {"tutorial": SAMPLE})
                self.assertFalse(ok.isError)
                bad = await session.call_tool("validate_tutorial", {"tutorial": {}})
                self.assertTrue(bad.isError)


if __name__ == "__main__":
    unittest.main()
