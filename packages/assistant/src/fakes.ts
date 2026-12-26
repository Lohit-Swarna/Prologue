/** A stand-in for Claude's streamed answers. Each reply is a list of blocks, and why it stopped. */
export type Block = { text: string } | { use: string; input: unknown } | { mcp: string; server: string }
export function streamed(blocks: Block[], stop = blocks.some((b) => 'use' in b) ? 'tool_use' : 'end_turn', model = 'claude-opus-5-6'): string {
  const events: { type: string; [key: string]: unknown }[] = [{ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } } }]
  blocks.forEach((b, index) => {
    if ('text' in b) events.push({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index, delta: { type: 'text_delta', text: b.text } })
    else if ('use' in b) events.push({ type: 'content_block_start', index, content_block: { type: 'tool_use', id: `use_${index}`, name: b.use, input: {} } }, { type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } })
    else events.push({ type: 'content_block_start', index, content_block: { type: 'mcp_tool_use', id: `mcp_${index}`, name: b.mcp, server_name: b.server, input: {} } })
    events.push({ type: 'content_block_stop', index })
  })
  events.push({ type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 500 } }, { type: 'message_stop' })
  return events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('')
}
