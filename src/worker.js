import { jwtVerify, createRemoteJWKSet } from "jose";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store, private"}})}
async function getIdentity(request,env){
 const token=request.headers.get("cf-access-jwt-assertion");
 if(!token||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD)return null;
 const issuer=env.ACCESS_TEAM_DOMAIN.replace(/\/$/,"");
 try{
  const jwks=createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  const {payload}=await jwtVerify(token,jwks,{issuer,audience:env.ACCESS_AUD});
  const email=String(payload.email||"").trim().toLowerCase();
  const allowed=String(env.ALLOWED_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  return email&&allowed.includes(email)?email:null;
 }catch{return null}
}
function cleanText(value){
 return String(value||"").replace(/\u0000/g," ").replace(/[ \t]+/g," ").replace(/\r/g,"").replace(/\n{3,}/g,"\n\n").trim().slice(0,180000);
}
function extractFields(text,url){
 const lines=text.split("\n").map(x=>x.trim()).filter(Boolean), joined=lines.join("\n"), first=lines.slice(0,140).join(" ");
 const municipality=(joined.match(/(?:Prefeitura Municipal de|Munic[ií]pio de|Prefeitura de)\s+([A-ZÀ-Ú][^\n,;]{2,70})/i)?.[1]||joined.match(/(?:C[aâ]mara Municipal de)\s+([A-ZÀ-Ú][^\n,;]{2,70})/i)?.[1]||"").replace(/\s+(?:torna p[uú]blico|abre|faz saber).*$/i,"").trim();
 const boardNames=["Cebraspe","CESPE","Fundação Getulio Vargas","FGV","Fundação Carlos Chagas","FCC","Instituto AOCP","IBFC","Vunesp","Consulplan","IADES","Quadrix","IDECAN","Instituto Access","Fundatec","Legalle","Instituto Brasileiro de Formação e Capacitação"];
 const board=boardNames.find(name=>first.toLocaleLowerCase("pt-BR").includes(name.toLocaleLowerCase("pt-BR")))||"";
 let role="";
 const rolePatterns=[/\b\d{1,2}\s*[–—-]\s*([A-ZÀ-Ú][A-ZÀ-Ú0-9 /()-]{3,90})\s*\((?:Banescor|Banestes)\)/i,/\bAS\s*[-–—]\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{3,80})/i,/###\s*Cargo\s*Remuneração[\s\S]{0,500}?\n\s*([A-ZÀ-Ú][A-Za-zÀ-ÿ ]{3,80})\s+R\$/i];
 for(const re of rolePatterns){const m=joined.match(re);if(m){role=m[1].replace(/\s+/g," ").trim();break}}
 if(!role){const m=joined.match(/(?:Cargo|Emprego Público)\s*[:\n-]+\s*([A-ZÀ-Ú][^\n.;]{3,80})/i);if(m)role=m[1].trim()}
 const title=lines.slice(0,24).find(x=>/(concurso público|processo seletivo|edital nº?)/i.test(x))||"";
 let content="";
 const annexStart=joined.search(/ANEXO\s+IV\s*[\s\S]{0,250}?CONTE[ÚU]DO\s+PROGRAM[ÁA]TICO/i);
 if(annexStart>=0){const heading=joined.slice(annexStart).search(/CONTE[ÚU]DO\s+PROGRAM[ÁA]TICO/i), startAt=annexStart+heading, tail=joined.slice(startAt), endAt=tail.search(/ANEXO\s+V\b/i);content=(endAt>200?tail.slice(0,endAt):tail).slice(0,60000).trim()}
 if(!content){const contentStart=joined.search(/(conte[uú]do program[aá]tico|programa das provas|conhecimentos gerais|conhecimentos espec[ií]ficos|provas objetivas)/i);if(contentStart>=0){const tail=joined.slice(contentStart),stop=tail.search(/\n\s*(?:[0-9]+\.?\s*)?(?:das inscrições|cronograma|dos requisitos|da remuneração|dos vencimentos|das provas discursivas|dos recursos|da classificação)/i);content=(stop>300?tail.slice(0,stop):tail).slice(0,60000)}}
 const cleanedLines=(content||"").split("\n").map(line=>line.replace(/https?:\/\/\S+|www\.\S+/gi," ").replace(/\b[A-Za-z0-9+/]{100,}={0,2}\b/g," ").trim()).filter(line=>line&&!/^(?:CNPJ\b|P\.?C\.?I\.?MARKPCI\b)/i.test(line)&&!/Casa Legislativa/i.test(line));
 content=cleanedLines.join("\n").replace(/\s{2,}/g," ").trim();
 const topicLines=cleanedLines.map(x=>x.trim()).filter(x=>x.length>2&&x.length<240).slice(0,500);
 return {municipality,board,role,title,content,topicLines,sourceUrl:url,confidence:{municipality:!!municipality,board:!!board,role:!!role,content:!!content}};
}function safeExternalUrl(raw){
 let u;try{u=new URL(raw)}catch{return null}
 if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;
 const host=u.hostname.toLowerCase();
 if(host==="localhost"||host.endsWith(".localhost")||host==="127.0.0.1"||host==="::1"||/^10\./.test(host)||/^192\.168\./.test(host)||/^172\.(1[6-9]|2\d|3[01])\./.test(host)||host==="169.254.169.254")return null;
 return u;
}
function unwrapRybenaUrl(url){
 if(url.hostname.toLowerCase()==="www.concursosfcc.com.br"&&url.pathname.toLowerCase()==="/rybena/web/index.html"){
  const inner=url.searchParams.get("file");
  const parsed=inner?safeExternalUrl(inner):null;
  if(!parsed)return null;
  return parsed;
 }
 return url;
}async function fetchEditalPdf(request){
 let body;try{body=await request.json()}catch{return json({error:"Envie um JSON com o link do edital."},400)}
 const inputUrl=safeExternalUrl(body?.url||"");const url=inputUrl?unwrapRybenaUrl(inputUrl):null;if(!url)return json({error:"Link inválido ou visualizador sem PDF público. Informe um link direto para o arquivo."},400);
 try{
  const response=await fetch(url.toString(),{redirect:"follow",headers:{"user-agent":"Mozilla/5.0 (compatible; EstudosApp/1.0; +https://estudos.samuelanjos857.workers.dev)","accept":"application/pdf,*/*;q=0.8"}});
  if(!response.ok)return json({error:`O site respondeu com HTTP ${response.status}.`},422);
  const finalUrl=safeExternalUrl(response.url);if(!finalUrl)return json({error:"O link redirecionou para um endereço não permitido."},422);
  const type=(response.headers.get("content-type")||"").toLowerCase();
  const declared=Number(response.headers.get("content-length")||0);
  if(declared>12582912)return json({error:"O arquivo ultrapassa o limite de 12 MB."},413);
  const bytes=await response.arrayBuffer();if(bytes.byteLength>12582912)return json({error:"O arquivo ultrapassa o limite de 12 MB."},413);
  const signature=new Uint8Array(bytes.slice(0,5));
  if(!(type.includes("pdf")||finalUrl.pathname.toLowerCase().endsWith(".pdf")||signature.toString()==="37,80,68,70,45"))return json({error:"O endereço não retornou um arquivo PDF."},415);
  return new Response(bytes,{status:200,headers:{"content-type":"application/pdf","content-length":String(bytes.byteLength),"cache-control":"no-store, private","x-edital-source":finalUrl.toString()}});
 }catch(error){return json({error:"Não consegui baixar o PDF do site de origem.",detail:String(error?.message||error).slice(0,220)},422)}
}
async function parseEdital(request){
 let body;try{body=await request.json()}catch{return json({error:"Envie um JSON com o link do edital."},400)}
 const inputUrl=safeExternalUrl(body?.url||"");const url=inputUrl?unwrapRybenaUrl(inputUrl):null;if(!url)return json({error:"Link inválido ou visualizador sem PDF público. Informe um link direto para o arquivo."},400);
 try{
  const response=await fetch(url.toString(),{redirect:"follow",headers:{"user-agent":"EstudosApp/1.0 edital-reader"}});
  if(!response.ok)return json({error:`O site respondeu com HTTP ${response.status}. Verifique se o link é público e direto.`},422);
  const finalUrl=safeExternalUrl(response.url);if(!finalUrl)return json({error:"O link redirecionou para um endereço não permitido."},422);
  const type=(response.headers.get("content-type")||"").toLowerCase();
  const declared=Number(response.headers.get("content-length")||0);
  if(declared>12582912)return json({error:"O arquivo ultrapassa o limite de 12 MB."},413);
  const buffer=await response.arrayBuffer();if(buffer.byteLength>12582912)return json({error:"O arquivo ultrapassa o limite de 12 MB."},413);
  let text="";
  if(type.includes("pdf")||finalUrl.pathname.toLowerCase().endsWith(".pdf")||new Uint8Array(buffer.slice(0,5)).toString()==="37,80,68,70,45"){
   const pdf=await getDocument({data:new Uint8Array(buffer),useSystemFonts:true,disableFontFace:true,isEvalSupported:false,useWasm:false}).promise;
   const pages=[];for(let i=1;i<=Math.min(pdf.numPages,180);i++){const page=await pdf.getPage(i);const content=await page.getTextContent();const items=content.items.filter(item=>item.str&&item.str.trim()).map(item=>({text:item.str,x:item.transform?.[4]||0,y:item.transform?.[5]||0})).sort((a,b)=>Math.abs(b.y-a.y)>2?b.y-a.y:a.x-b.x);const rows=[];for(const item of items){let row=rows.find(r=>Math.abs(r.y-item.y)<=2);if(!row){row={y:item.y,parts:[]};rows.push(row)}row.parts.push(item)}pages.push(rows.sort((a,b)=>b.y-a.y).map(row=>row.parts.sort((a,b)=>a.x-b.x).map(x=>x.text).join(" ")).join("\n"));}
   text=pages.join("\n");
  }else if(type.includes("html")||type.includes("text")||!type){
   text=new TextDecoder("utf-8").decode(buffer).replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/h[1-6]>/gi,"\n").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">");
  }else return json({error:"Formato não reconhecido. Use um PDF ou uma página HTML pública."},415);
  text=cleanText(text);if(text.length<250)return json({error:"Não consegui extrair texto suficiente. O PDF pode ser digitalizado como imagem ou exigir login."},422);
  return json({ok:true,...extractFields(text,finalUrl.toString()),pages:typeof pdf!=="undefined"?pdf.numPages:null,extractedChars:text.length});
 }catch(error){return json({error:"Não foi possível ler esse edital. O arquivo pode estar protegido, digitalizado ou bloquear o acesso automático.",detail:String(error?.message||error).slice(0,220)},422)}
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith("/api/")){
  const email=await getIdentity(request,env);
  if(!email)return json({error:"Acesso não autorizado."},401);
  if(url.pathname==="/api/fetch-edital"&&request.method==="POST")return fetchEditalPdf(request);
  if(url.pathname==="/api/parse-edital"&&request.method==="POST")return parseEdital(request);
  if(url.pathname==="/api/data"&&request.method==="GET"){
   const row=await env.DB.prepare("SELECT data_json, updated_at FROM user_data WHERE email = ?").bind(email).first();
   return json({email,data:row?JSON.parse(row.data_json):null,updatedAt:row?.updated_at||null});
  }
  if(url.pathname==="/api/data"&&request.method==="PUT"){
   let data;try{data=await request.json()}catch{return json({error:"JSON inválido."},400)}
   const arrays=["subjects","sessions","reviews","errors","events","contests","notes"];
   if(!data||typeof data!=="object"||arrays.some(k=>!Array.isArray(data[k])))return json({error:"Estrutura inválida."},400);
   const clean=JSON.stringify(data);if(clean.length>1500000)return json({error:"Dados muito grandes."},413);
   await env.DB.prepare("INSERT INTO user_data(email,data_json,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(email) DO UPDATE SET data_json=excluded.data_json,updated_at=CURRENT_TIMESTAMP").bind(email,clean).run();
   return json({ok:true,email,updatedAt:new Date().toISOString()});
  }
  return json({error:"Endpoint não encontrado."},404);
 }
 return env.ASSETS.fetch(request);
}};