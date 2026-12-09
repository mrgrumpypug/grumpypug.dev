"""Local stdio tools serving authored tutorial fixtures."""

import argparse
import json
import re
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator
from jsonschema.exceptions import ValidationError
from mcp.server.fastmcp import FastMCP
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
TUTORIALS = ROOT / "web/content/tutorials"
SCHEMA = json.loads((ROOT / "schemas/tutorial_spec.schema.json").read_text(encoding="utf-8"))
Draft202012Validator.check_schema(SCHEMA)
VALIDATOR = Draft202012Validator(SCHEMA)

mcp = FastMCP("grumpypug")


class ViewportPoint(BaseModel):
    """Normalized center of a circle or endpoint of an arrow."""

    x: float = Field(ge=0, le=1, allow_inf_nan=False)
    y: float = Field(ge=0, le=1, allow_inf_nan=False)


def checked(tutorial: dict[str, Any]) -> dict[str, Any]:
    try:
        VALIDATOR.validate(tutorial)
    except ValidationError as error:
        raise ValueError(f"{error.json_path}: {error.message}") from error
    ids = [step["id"] for step in tutorial["steps"]]
    if len(set(ids)) != len(ids):
        raise ValueError("Step ids must be unique within a tutorial")
    return tutorial


def catalog() -> dict[str, dict[str, Any]]:
    result = {}
    for path in sorted(TUTORIALS.glob("*.json")):
        try:
            tutorial = checked(json.loads(path.read_text(encoding="utf-8")))
            key = tutorial["id"]
            if key in result:
                raise ValueError(f"Duplicate tutorial id {key!r}")
            result[key] = tutorial
        except ValueError as error:
            raise ValueError(f"{path.name}: {error}") from error
    return result


@mcp.tool()
def list_tutorials() -> list[dict[str, str]]:
    """List local samples and their target applications."""
    return [
        {key: item[key] for key in ("id", "title", "app", "description")}
        for item in catalog().values()
    ]


@mcp.tool()
def validate_tutorial(tutorial: dict[str, Any]) -> dict[str, Any]:
    """Check an authored tutorial against the shared JSON Schema and step IDs."""
    checked(tutorial)
    return {"valid": True, "id": tutorial["id"], "step_count": len(tutorial["steps"])}


@mcp.tool()
def ground_prompt(
    prompt: str,
    tutorial_id: str,
    point: ViewportPoint | None = None,
) -> dict[str, Any]:
    """Ground a prompt in a named mock scene, optionally near an annotation."""
    if not prompt.strip():
        raise ValueError("Enter a non-empty prompt")
    tutorial = catalog().get(tutorial_id)
    if tutorial is None:
        raise ValueError(f"Unknown tutorial id {tutorial_id!r}. Use list_tutorials.")
    query = set(re.findall(r"\w+", prompt.casefold()))

    def rank(step: dict[str, Any]) -> tuple[bool, int, float]:
        target = step["target"]
        dx = abs(point.x - target["x"]) if point else 0
        dy = abs(point.y - target["y"]) if point else 0
        words = set(re.findall(r"\w+", f"{step['title']} {step['why']}".casefold()))
        return (
            bool(point and dx <= target["w"] / 2 and dy <= target["h"] / 2),
            len(query & words),
            -(dx * dx + dy * dy),
        )

    step = max(tutorial["steps"], key=rank)
    return {"source": "mock", "step_id": step["id"], "target": step["target"], "tutorial": tutorial}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stdio", action="store_true", help="Serve MCP on standard input and output (default)")
    parser.parse_args()
    mcp.run(transport="stdio")
