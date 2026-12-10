import fs from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
const schema = JSON.parse(
  fs.readFileSync(
    new URL("../../schemas/tutorial_spec.schema.json", import.meta.url),
  ),
);
const validate = new Ajv2020({ allErrors: true }).compile(schema);
const dir = new URL("../content/tutorials/", import.meta.url);
const ids = new Set();
for (const name of fs
  .readdirSync(dir)
  .filter((name) => name.endsWith(".json"))) {
  const item = JSON.parse(fs.readFileSync(new URL(name, dir)));
  if (!validate(item))
    throw Error(name + " " + JSON.stringify(validate.errors));
  if (
    ids.has(item.id) ||
    new Set(item.steps.map((s) => s.id)).size !== item.steps.length
  )
    throw Error(name + " contains a duplicate ID");
  ids.add(item.id);
  for (const {
    target: { x, y, w, h },
  } of item.steps) {
    if (x - w / 2 < 0 || y - h / 2 < 0 || x + w / 2 > 1 || y + h / 2 > 1)
      throw Error(name + " has an out-of-bounds target");
  }
}
if (!ids.size) throw Error("A sample tutorial is required");
console.log("Validated " + ids.size + " tutorials");
