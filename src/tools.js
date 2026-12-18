'use strict';
// A tool = { name, description, inputSchema (JSON Schema), run(input, ctx) -> string | object }.
// validate() is intentionally small: it checks required fields and basic types, which catches most bad model output.

function validate(schema, input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return ['input must be an object'];
  for (const key of schema.required || []) if (!(key in input)) errors.push(`missing required field "${key}"`);
  for (const [key, spec] of Object.entries(schema.properties || {})) {
    if (!(key in input)) continue;
    const v = input[key], t = spec.type;
    if (t === 'string' && typeof v !== 'string') errors.push(`"${key}" must be a string`);
    if (t === 'number' && typeof v !== 'number') errors.push(`"${key}" must be a number`);
    if (t === 'boolean' && typeof v !== 'boolean') errors.push(`"${key}" must be a boolean`);
    if (spec.enum && !spec.enum.includes(v)) errors.push(`"${key}" must be one of ${spec.enum.join(', ')}`);
  }
  return errors;
}

function registry(tools) {
  const map = new Map();
  for (const t of tools) {
    if (!t.name || !t.inputSchema || typeof t.run !== 'function') throw new Error('tool needs name, inputSchema and run');
    if (map.has(t.name)) throw new Error('duplicate tool: ' + t.name);
    map.set(t.name, t);
  }
  return {
    list: () => [...map.values()],
    async call(name, input, ctx) {
      const tool = map.get(name);
      if (!tool) return { ok: false, content: `Unknown tool "${name}". Available: ${[...map.keys()].join(', ')}` };
      const errors = validate(tool.inputSchema, input);
      if (errors.length) return { ok: false, content: 'Invalid input: ' + errors.join('; ') };
      try {
        const out = await tool.run(input, ctx);
        return { ok: true, content: typeof out === 'string' ? out : JSON.stringify(out) };
      } catch (e) {
        return { ok: false, content: 'Tool failed: ' + e.message };
      }
    },
  };
}

module.exports = { registry, validate };
