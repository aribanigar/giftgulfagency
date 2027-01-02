import { serializeForScript } from "@/components/json-ld";
import { agentTools } from "@/lib/agents/tools";

/**
 * Registers the site's read-only tools with agents running in the browser
 * (WebMCP). Inline rather than an effect, so the tools exist as soon as the
 * page is parsed. Each call is answered by our own /mcp endpoint. Chrome moved
 * the API from navigator to document, so both are tried; browsers without it
 * do nothing. The endpoint isn't written as a quoted path because Googlebot
 * would crawl it as a page.
 */
const script = `(function(tools){
var seen=[];
[document.modelContext,navigator.modelContext].forEach(function(mc){
if(!mc||typeof mc.registerTool!=="function"||seen.indexOf(mc)>-1)return;
seen.push(mc);
tools.forEach(function(t){
try{
var r=mc.registerTool({name:t.name,title:t.title,description:t.description,inputSchema:t.inputSchema,annotations:t.annotations,
execute:function(input,options){
return fetch(new URL("mcp",location.origin),{method:"POST",signal:options&&options.signal,
headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream"},
body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:t.name,arguments:input||{}}})})
.then(function(res){return res.json()})
.then(function(m){if(m.error)throw new Error(m.error.message);return m.result});
}});
if(r&&r.catch)r.catch(function(){});
}catch(e){}
});
});
})(`;

export function WebMcp() {
  return <script dangerouslySetInnerHTML={{ __html: `${script}${serializeForScript(agentTools)})` }} />;
}
