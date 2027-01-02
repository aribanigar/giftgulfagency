/**
 * Attributes that expose a form as a WebMCP tool. There is no
 * `toolautosubmit`: an agent can fill the form in, the visitor sends it.
 */
export function formTool(name: string, description: string) {
  return { toolname: name, tooldescription: description } as Record<string, string>;
}
