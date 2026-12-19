import {writeFile,readFile} from 'node:fs/promises';
import {schemaOf} from './migrate.mjs';
const camel=name=>name.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
const types={uuid:'uuid',text:'text',bool:'boolean',int2:'smallint',int4:'integer',int8:'bigint',numeric:'numeric',jsonb:'jsonb',timestamptz:'timestamp',time:'time',date:'date'};
export async function generateSchema(client,scope,write=false){
 const schema=schemaOf(scope);
 const {rows}=await client.query(`SELECT c.relname AS tbl,a.attname AS col,t.typname AS typ,a.attnotnull AS required,a.attidentity AS identity,a.attgenerated AS generated,
 pg_get_expr(d.adbin,d.adrelid) AS def,c.relkind AS kind,
 COALESCE((SELECT array_agg(p.attname::text ORDER BY k.ordinality) FROM pg_constraint con CROSS JOIN LATERAL unnest(con.conkey) WITH ORDINALITY k(num,ordinality) JOIN pg_attribute p ON p.attrelid=c.oid AND p.attnum=k.num WHERE con.conrelid=c.oid AND con.contype='p'),'{}') AS pk
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid JOIN pg_type t ON t.oid=a.atttypid LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
 WHERE n.nspname=$1 AND c.relkind IN ('r','v') AND a.attnum>0 AND NOT a.attisdropped ORDER BY c.relname,a.attnum`,[schema]);
 const tables=new Map(),imports=new Set(['pgSchema']);
 for(const row of rows){if(!tables.has(row.tbl))tables.set(row.tbl,[]);tables.get(row.tbl).push(row);if(!types[row.typ])throw Error('Unknown type '+row.typ);imports.add(types[row.typ]);}
 let body='';let useSql=false;
 for(const [table,cols] of tables){
  const pk=cols[0].pk,view=cols[0].kind==='v';
  body+='export const '+camel(table)+' = schema.'+(view?'view':'table')+'('+JSON.stringify(table)+', {\n';
  for(const c of cols){
   let expr=types[c.typ]+'('+JSON.stringify(c.col);
   if(c.typ==='int8')expr+=', { mode: "bigint" }';
   if(c.typ==='timestamptz')expr+=', { withTimezone: true, mode: "date" }';
   expr+=')';
   if(c.identity)expr+='.generatedAlwaysAsIdentity({ cache: 1 })';
   else if(c.generated){expr+='.generatedAlwaysAs(sql.raw('+JSON.stringify(c.def)+'))';useSql=true;}
   else if(c.def){expr+='.default(sql.raw('+JSON.stringify(c.def)+'))';useSql=true;}
   if(c.required)expr+='.notNull()';
   if(pk.length===1&&pk[0]===c.col)expr+='.primaryKey()';
   body+='  '+camel(c.col)+': '+expr+',\n';
  }
  if(view)body+='}).existing();\n\n';
  else if(pk.length>1){imports.add('primaryKey');body+='}, t => [primaryKey({ columns: ['+pk.map(c=>'t.'+camel(c)).join(', ')+'] })]);\n\n';}
  else body+='});\n\n';
 }
 const source='// Generated from migrated PostgreSQL 18 catalog. SQL migrations own constraints, indexes and grants.\n// Do not use ORM push or database generation from these mappings.\n'+(useSql?'import { sql } from "drizzle-orm";\n':'')+'import { '+[...imports].sort().join(', ')+' } from "drizzle-orm/pg-core";\nconst schema = pgSchema('+JSON.stringify(schema)+');\n\n'+body.trimEnd()+'\n';
 const file=new URL('../../packages/db/src/schema/'+scope+'.ts',import.meta.url);
 if(write)await writeFile(file,source);
 else if(await readFile(file,'utf8')!==source)throw Error('ORM schema differs from catalog in '+scope);
 return {tables:[...tables.values()].filter(cs=>cs[0].kind==='r').length,views:[...tables.values()].filter(cs=>cs[0].kind==='v').length,columns:rows.length};
}
