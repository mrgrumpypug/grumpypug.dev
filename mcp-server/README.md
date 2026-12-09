# Local tutorial tools

Use Python 3.11+ from the repository root.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r mcp-server/requirements.txt
python -m unittest discover -s mcp-server/tests -v
python mcp-server/server.py --stdio
```

For an MCP host, set the command to the absolute path of the virtual environment's Python interpreter. Set the arguments to the absolute path of `mcp-server/server.py` followed by `--stdio`. The process reserves stdout for the MCP protocol. It does not open a port.

| Tool | Input | Result |
| --- | --- | --- |
| `list_tutorials` | None | IDs and descriptions from `web/content/tutorials/*.json`. |
| `validate_tutorial` | Tutorial object | Confirmation and step count, or a validation error. |
| `ground_prompt` | Prompt, tutorial ID, optional normalized point | Selected step ID, target, validated tutorial and explicit mock source. |

The deterministic mock prioritizes the target containing the point, then matching words and proximity. Ties follow authored step order. A point can represent a circle center or the tip of an arrow. No screenshot or model is required. The mock reads current content on each request.

The original studio context archive omitted the tutorial schema. The provisional contract in `schemas/tutorial_spec.schema.json` defines center coordinates and target extents as fractions of the viewport. The server additionally checks for duplicate tutorial and step IDs.
